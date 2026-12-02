package database

import (
	"context"
	_ "embed"
	"fmt"
	"log/slog"
	"time"

	_ "github.com/go-sql-driver/mysql"
	"github.com/jmoiron/sqlx"
)

//go:embed migrations/0001_init_schema.sql
var initSchemaSQL string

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

// Migrate applies the embedded idempotent SQL schema to MySQL.
func Migrate(ctx context.Context, db *sqlx.DB) error {
	if _, err := db.ExecContext(ctx, initSchemaSQL); err != nil {
		return fmt.Errorf("run schema migration: %w", err)
	}
	return nil
}
