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

	// Background worker: flush buffered article view counts & auto-publish scheduled stories
	go func() {
		flushTicker := time.NewTicker(20 * time.Second)
		schedTicker := time.NewTicker(60 * time.Second)
		defer flushTicker.Stop()
		defer schedTicker.Stop()

		for {
			select {
			case <-ctx.Done():
				if counts := viewBuf.Drain(); len(counts) > 0 {
					flushCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
					_ = repo.FlushViews(flushCtx, counts)
					cancel()
				}
				return
			case <-flushTicker.C:
				if counts := viewBuf.Drain(); len(counts) > 0 {
					if err := repo.FlushViews(ctx, counts); err != nil {
						slog.Warn("failed to flush view buffer", "error", err)
					}
				}
			case <-schedTicker.C:
				if published, err := repo.PublishScheduledPosts(ctx); err == nil && published > 0 {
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
}
