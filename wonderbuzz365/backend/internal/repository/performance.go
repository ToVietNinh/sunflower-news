package repository

import (
	"context"
	"database/sql"
	"errors"

	"github.com/jmoiron/sqlx"
	"sunflower-news/backend/internal/performance"
)

// ListPerformanceMembers returns staff accounts and anyone else credited with an article.
func (r *NewsRepository) ListPerformanceMembers(ctx context.Context) ([]performance.Member, error) {
	members := []performance.Member{}
	err := r.db.SelectContext(ctx, &members, `
		SELECT id, name, slug, avatar_url, newsroom_role, system_role, status
		FROM users u
		WHERE system_role <> 'reader' OR EXISTS(SELECT 1 FROM posts p WHERE p.author_id = u.id)
		ORDER BY name, id
	`)
	return members, err
}

func (r *NewsRepository) ListPerformancePosts(ctx context.Context) ([]performance.Post, error) {
	posts := []performance.Post{}
	err := r.db.SelectContext(ctx, &posts, `SELECT id, author_id, title, slug, status, published_at FROM posts`)
	return posts, err
}

// ListKPITargets returns the targets in force for a month (YYYY-MM).
func (r *NewsRepository) ListKPITargets(ctx context.Context, month string) ([]performance.Target, error) {
	targets := []performance.Target{}
	err := r.db.SelectContext(ctx, &targets, `
		SELECT t.user_id, t.article_target, t.view_target
		FROM kpi_targets t
		JOIN (
			SELECT user_id, MAX(effective_month) AS effective_month
			FROM kpi_targets WHERE effective_month <= ? GROUP BY user_id
		) latest USING (user_id, effective_month)
	`, month)
	return targets, err
}

// SaveKPITargets sets the same targets for several staff accounts starting with a month.
func (r *NewsRepository) SaveKPITargets(ctx context.Context, actorID uint64, month string, userIDs []uint64, articles, views int64) error {
	unique := make(map[uint64]bool, len(userIDs))
	for _, id := range userIDs {
		unique[id] = true
	}
	tx, err := r.db.BeginTxx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	query, args, err := sqlx.In(`SELECT id, name FROM users WHERE system_role <> 'reader' AND id IN (?) ORDER BY id FOR UPDATE`, userIDs)
	if err != nil {
		return err
	}
	var found []struct {
		ID   uint64 `db:"id"`
		Name string `db:"name"`
	}
	if err := tx.SelectContext(ctx, &found, query, args...); err != nil {
		return err
	}
	if len(found) != len(unique) {
		return ErrNotFound
	}
	for _, member := range found {
		var before performance.Target
		err := tx.GetContext(ctx, &before, `
			SELECT article_target, view_target FROM kpi_targets
			WHERE user_id = ? AND effective_month <= ? ORDER BY effective_month DESC LIMIT 1
		`, member.ID, month)
		if err != nil && !errors.Is(err, sql.ErrNoRows) {
			return err
		}
		if before.Articles != articles || before.Views != views {
			if err := writeAudit(ctx, tx, actorID, auditTargetsChanged, member.ID, member.Name,
				describeTargets(before.Articles, before.Views), describeTargets(articles, views)+" from "+month); err != nil {
				return err
			}
		}
		if _, err := tx.ExecContext(ctx, `
			INSERT INTO kpi_targets (user_id, effective_month, article_target, view_target) VALUES (?, ?, ?, ?)
			ON DUPLICATE KEY UPDATE article_target = ?, view_target = ?
		`, member.ID, month, articles, views, articles, views); err != nil {
			return err
		}
	}
	return tx.Commit()
}
