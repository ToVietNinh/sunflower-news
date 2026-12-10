package database

import (
	"context"
	"embed"
	"fmt"
	"io/fs"
	"log/slog"
	"time"

	_ "github.com/go-sql-driver/mysql"
	"github.com/jmoiron/sqlx"
)

//go:embed migrations/*.sql
var migrationFiles embed.FS

// Connect opens a MySQL connection pool with startup retries (ideal when MySQL starts alongside in Docker).
func Connect(ctx context.Context, dsn string) (*sqlx.DB, error) {
	var db *sqlx.DB
	var err error

	for attempt := 1; attempt <= 20; attempt++ {
		db, err = sqlx.Open("mysql", dsn)
		if err == nil {
			db.SetMaxOpenConns(25)
			db.SetMaxIdleConns(10)
			db.SetConnMaxLifetime(5 * time.Minute)
			db.SetConnMaxIdleTime(2 * time.Minute)

			pingCtx, cancel := context.WithTimeout(ctx, 3*time.Second)
			err = db.PingContext(pingCtx)
			cancel()
			if err == nil {
				return db, nil
			}
			_ = db.Close()
		}

		slog.Warn(
			"waiting for MySQL connection",
			"attempt", attempt,
			"error", err,
			"hint", "ensure MySQL is running (e.g. docker compose -f docker-compose.mysql.yml up -d or make mysql-up)",
		)
		select {
		case <-ctx.Done():
			return nil, ctx.Err()
		case <-time.After(2 * time.Second):
		}
	}

	return nil, fmt.Errorf("failed to connect to MySQL after retries: %w", err)
}

// Migrate runs pending migrations on one connection holding a database-scoped lock.
func Migrate(ctx context.Context, db *sqlx.DB) error {
	const lockName = "SHA2(CONCAT(DATABASE(), ':sunflower:migrations'), 256)"
	conn, err := db.Connx(ctx)
	if err != nil {
		return err
	}
	defer conn.Close()

	var locked int
	if err := conn.GetContext(ctx, &locked, "SELECT GET_LOCK("+lockName+", 30)"); err != nil {
		return fmt.Errorf("acquire migration lock: %w", err)
	}
	if locked != 1 {
		return fmt.Errorf("timed out waiting for migration lock")
	}
	defer func() {
		releaseCtx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
		defer cancel()
		_, _ = conn.ExecContext(releaseCtx, "DO RELEASE_LOCK("+lockName+")")
	}()

	if _, err := conn.ExecContext(ctx, `
		CREATE TABLE IF NOT EXISTS schema_migrations (
			version VARCHAR(191) NOT NULL PRIMARY KEY,
			applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
		) ENGINE=InnoDB
	`); err != nil {
		return fmt.Errorf("create migration ledger: %w", err)
	}

	files, err := fs.ReadDir(migrationFiles, "migrations")
	if err != nil {
		return err
	}
	for _, file := range files {
		version := file.Name()
		var applied bool
		if err := conn.GetContext(ctx, &applied,
			`SELECT EXISTS(SELECT 1 FROM schema_migrations WHERE version = ?)`, version); err != nil {
			return fmt.Errorf("read migration %s: %w", version, err)
		}
		if applied {
			continue
		}
		sql, err := migrationFiles.ReadFile("migrations/" + version)
		if err != nil {
			return err
		}
		if _, err := conn.ExecContext(ctx, string(sql)); err != nil {
			return fmt.Errorf("apply migration %s: %w", version, err)
		}
		if _, err := conn.ExecContext(ctx, `INSERT INTO schema_migrations (version) VALUES (?)`, version); err != nil {
			return fmt.Errorf("record migration %s: %w", version, err)
		}
	}
	return nil
}
