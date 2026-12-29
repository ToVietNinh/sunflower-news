package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"github.com/jmoiron/sqlx"
	"sunflower-news/backend/internal/domain"
)

const (
	auditMemberAdded        = "member_added"
	auditMemberRemoved      = "member_removed"
	auditRoleChanged        = "role_changed"
	auditStatusChanged      = "status_changed"
	auditNameChanged        = "name_changed"
	auditProfileChanged     = "profile_changed"
	auditAuthorChanged      = "author_changed"
	auditArticleDeleted     = "article_deleted"
	auditArticleUnpublished = "article_unpublished"
	auditPublishDateChanged = "publish_date_changed"
	auditTargetsChanged     = "targets_changed"
)

type AuditEntry struct {
	ID          uint64    `db:"id" json:"id"`
	CreatedAt   time.Time `db:"created_at" json:"created_at"`
	ActorID     uint64    `db:"actor_id" json:"actor_id"`
	ActorName   string    `db:"actor_name" json:"actor_name"`
	Action      string    `db:"action" json:"action"`
	SubjectID   uint64    `db:"subject_id" json:"subject_id"`
	SubjectName string    `db:"subject_name" json:"subject_name"`
	OldValue    string    `db:"old_value" json:"old_value"`
	NewValue    string    `db:"new_value" json:"new_value"`
}

// writeAudit runs in the same transaction as the change, so neither is saved alone.
func writeAudit(ctx context.Context, tx *sqlx.Tx, actorID uint64, action string, subjectID uint64, subject, oldValue, newValue string) error {
	_, err := tx.ExecContext(ctx, `
		INSERT INTO audit_log (actor_id, actor_name, action, subject_id, subject_name, old_value, new_value)
		VALUES (?, COALESCE((SELECT name FROM users WHERE id = ?), ''), ?, ?, ?, ?, ?)
	`, actorID, actorID, action, subjectID, subject, oldValue, newValue)
	return err
}

// ListAuditEntries returns the newest entries first. A non-zero before continues an
// earlier page from that entry.
func (r *NewsRepository) ListAuditEntries(ctx context.Context, before uint64, limit int) ([]AuditEntry, error) {
	entries := []AuditEntry{}
	err := r.db.SelectContext(ctx, &entries, `
		SELECT id, created_at, actor_id, actor_name, action, subject_id, subject_name, old_value, new_value
		FROM audit_log WHERE ? = 0 OR id < ? ORDER BY id DESC LIMIT ?
	`, before, before, limit)
	return entries, err
}

// AddMember creates an account on behalf of an administrator.
func (r *NewsRepository) AddMember(ctx context.Context, actorID uint64, user *domain.Author) error {
	tx, err := r.db.BeginTxx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if err := createUser(ctx, tx, user); err != nil {
		return err
	}
	if err := writeAudit(ctx, tx, actorID, auditMemberAdded, user.ID, user.Name, "", user.SystemRole); err != nil {
		return err
	}
	return tx.Commit()
}

type memberState struct {
	Name       string `db:"name"`
	SystemRole string `db:"system_role"`
	Status     string `db:"status"`
}

func lockMember(ctx context.Context, tx *sqlx.Tx, id uint64) (memberState, error) {
	var member memberState
	err := tx.GetContext(ctx, &member, `SELECT name, system_role, status FROM users WHERE id = ? FOR UPDATE`, id)
	if errors.Is(err, sql.ErrNoRows) {
		err = ErrNotFound
	}
	return member, err
}

type postState struct {
	Title       string    `db:"title"`
	AuthorID    uint64    `db:"author_id"`
	Status      string    `db:"status"`
	PublishedAt time.Time `db:"published_at"`
}

func lockPost(ctx context.Context, tx *sqlx.Tx, id uint64) (postState, error) {
	var post postState
	err := tx.GetContext(ctx, &post, `SELECT title, author_id, status, published_at FROM posts WHERE id = ? FOR UPDATE`, id)
	if errors.Is(err, sql.ErrNoRows) {
		err = ErrNotFound
	}
	return post, err
}

func userName(ctx context.Context, tx *sqlx.Tx, id uint64) (string, error) {
	var name string
	err := tx.GetContext(ctx, &name, `SELECT name FROM users WHERE id = ?`, id)
	return name, err
}

// auditPostUpdate records changes that move an article between people or months.
func auditPostUpdate(ctx context.Context, tx *sqlx.Tx, actorID uint64, before postState, after *domain.Article) error {
	record := func(action, oldValue, newValue string) error {
		return writeAudit(ctx, tx, actorID, action, after.ID, after.Title, oldValue, newValue)
	}
	if before.AuthorID != after.AuthorID {
		oldName, err := userName(ctx, tx, before.AuthorID)
		if err != nil {
			return err
		}
		newName, err := userName(ctx, tx, after.AuthorID)
		if err != nil {
			return err
		}
		if err := record(auditAuthorChanged, oldName, newName); err != nil {
			return err
		}
	}
	if before.Status != "published" {
		return nil
	}
	if after.Status != "published" {
		return record(auditArticleUnpublished, before.Status, after.Status)
	}
	// The editor drops seconds from the date, which is not a real change.
	if before.PublishedAt.Sub(after.PublishedAt).Abs() >= time.Minute {
		return record(auditPublishDateChanged, before.PublishedAt.UTC().Format(time.RFC3339), after.PublishedAt.UTC().Format(time.RFC3339))
	}
	return nil
}

func describeTargets(articles, views int64) string {
	return fmt.Sprintf("%d articles, %d views", articles, views)
}
