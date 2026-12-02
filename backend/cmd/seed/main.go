package main

import (
	"context"
	"log/slog"
	"os"

	"sunflower-news/backend/internal/config"
	"sunflower-news/backend/internal/database"
)

func main() {
	cfg := config.Load()
	ctx := context.Background()

	db, err := database.Connect(ctx, cfg.DBDSN)
	if err != nil {
		slog.Error("connect MySQL failed", "error", err)
		os.Exit(1)
	}
	defer db.Close()

	if err := database.Migrate(ctx, db); err != nil {
		slog.Error("migrate failed", "error", err)
		os.Exit(1)
	}

	if err := database.Seed(ctx, db); err != nil {
		slog.Error("seed failed", "error", err)
		os.Exit(1)
	}
	slog.Info("Seed CLI finished successfully")
}
