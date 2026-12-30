package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"sunflower-news/backend/internal/cache"
	"sunflower-news/backend/internal/config"
	"sunflower-news/backend/internal/database"
	"sunflower-news/backend/internal/repository"
	"sunflower-news/backend/internal/router"
)

func main() {
	logger := slog.New(slog.NewTextHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))
	slog.SetDefault(logger)

	cfg := config.Load()

	if err := os.MkdirAll(cfg.UploadDir, 0o755); err != nil {
		slog.Error("failed to create upload directory", "error", err)
		os.Exit(1)
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	db, err := database.Connect(ctx, cfg.DBDSN)
	if err != nil {
		slog.Error("database connection failed", "error", err)
		os.Exit(1)
	}
	defer db.Close()
	slog.Info("connected to MySQL 8.0")

	if cfg.AutoMigrate {
		if err := database.Migrate(ctx, db); err != nil {
			slog.Error("schema migration failed", "error", err)
			os.Exit(1)
		}
		slog.Info("MySQL schema migrated")
	}

	if cfg.AutoSeed {
		if err := database.SeedIfEmpty(ctx, db); err != nil {
			slog.Error("initial database seed failed", "error", err)
			os.Exit(1)
		}
	}

	repo := repository.NewNewsRepository(db)
	memCache := cache.NewMemoryCache()
	viewBuf := cache.NewViewBuffer()

	workerCtx, stopWorker := context.WithCancel(context.Background())
	defer stopWorker()
	workerDone := make(chan struct{})
	flushViews := func() {
		counts := viewBuf.Drain()
		if len(counts) == 0 {
			return
		}
		flushCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		if err := repo.FlushViews(flushCtx, counts); err != nil {
			viewBuf.Restore(counts)
			slog.Warn("failed to flush view buffer", "error", err, "posts", len(counts))
		}
	}

	go func() {
		defer close(workerDone)
		flushTicker := time.NewTicker(20 * time.Second)
		schedTicker := time.NewTicker(60 * time.Second)
		defer flushTicker.Stop()
		defer schedTicker.Stop()

		for {
			select {
			case <-workerCtx.Done():
				flushViews()
				return
			case <-flushTicker.C:
				flushViews()
			case <-schedTicker.C:
				schedCtx, cancel := context.WithTimeout(workerCtx, 5*time.Second)
				published, err := repo.PublishScheduledPosts(schedCtx)
				cancel()
				registrationCtx, cancel := context.WithTimeout(workerCtx, 5*time.Second)
				cleanupErr := repo.DeleteExpiredRegistrations(registrationCtx)
				cancel()
				if cleanupErr != nil && workerCtx.Err() == nil {
					slog.Warn("failed to delete expired registration tokens", "error", cleanupErr)
				}
				if err != nil && workerCtx.Err() == nil {
					slog.Warn("failed to publish scheduled posts", "error", err)
				}
				if published > 0 {
					slog.Info("auto-published scheduled posts", "count", published)
					memCache.Clear()
				}
			}
		}
	}()

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           router.New(cfg, db, repo, memCache, viewBuf),
		ReadHeaderTimeout: 10 * time.Second,
	}

	go func() {
		slog.Info("Sunflower News Go API listening", "addr", "http://localhost:"+cfg.Port, "env", cfg.Env)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			slog.Error("HTTP server error", "error", err)
			stop()
		}
	}()

	<-ctx.Done()
	slog.Info("shutting down API server gracefully...")
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	_ = srv.Shutdown(shutdownCtx)
	stopWorker()
	<-workerDone
}
