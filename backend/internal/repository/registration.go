package repository

import (
	"context"
	"database/sql"
	"errors"

	"sunflower-news/backend/internal/domain"
)

// Concurrent requests for an address share a database cooldown, including across restarts.
func (r *NewsRepository) IssueRegistration(ctx context.Context, email string, digest []byte) (bool, error) {
	var exists bool
	err := r.db.GetContext(ctx, &exists, `SELECT EXISTS(SELECT 1 FROM users WHERE email = ?)`, email)
	if exists || err != nil {
		return false, err
	}
	_, err = r.db.ExecContext(ctx, `
		INSERT INTO registration_tokens (email, token_hash, expires_at, requested_at)
		VALUES (?, ?, UTC_TIMESTAMP(6) + INTERVAL 30 MINUTE, UTC_TIMESTAMP(6)) AS proposed(new_email, new_hash, new_expiry, new_request)
		ON DUPLICATE KEY UPDATE
			token_hash = IF(requested_at <= UTC_TIMESTAMP(6) - INTERVAL 1 MINUTE, new_hash, token_hash),
			expires_at = IF(requested_at <= UTC_TIMESTAMP(6) - INTERVAL 1 MINUTE, new_expiry, expires_at),
			requested_at = IF(requested_at <= UTC_TIMESTAMP(6) - INTERVAL 1 MINUTE, new_request, requested_at)
	`, email, digest)
	if err != nil {
		return false, err
	}
	var issued bool
	err = r.db.GetContext(ctx, &issued, `SELECT EXISTS(SELECT 1 FROM registration_tokens WHERE email = ? AND token_hash = ?)`, email, digest)
	return issued, err
}

func (r *NewsRepository) RegistrationTokenValid(ctx context.Context, digest []byte) (bool, error) {
	var valid bool
	err := r.db.GetContext(ctx, &valid, `SELECT EXISTS(SELECT 1 FROM registration_tokens WHERE token_hash = ? AND expires_at > UTC_TIMESTAMP(6))`, digest)
	return valid, err
}

func (r *NewsRepository) CompleteRegistration(ctx context.Context, digest []byte, user *domain.Author) error {
	tx, err := r.db.BeginTxx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	// The token identifies the mailbox. Never take the address from the completion form.
	err = tx.GetContext(ctx, &user.Email, `SELECT email FROM registration_tokens WHERE token_hash = ? AND expires_at > UTC_TIMESTAMP(6) FOR UPDATE`, digest)
	if errors.Is(err, sql.ErrNoRows) {
		return ErrNotFound
	}
	if err != nil {
		return err
	}
	if err := createUser(ctx, tx, user); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `UPDATE users SET email_verified_at = UTC_TIMESTAMP(6) WHERE id = ?`, user.ID); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM registration_tokens WHERE token_hash = ?`, digest); err != nil {
		return err
	}
	return tx.Commit()
}

func (r *NewsRepository) DeleteExpiredRegistrations(ctx context.Context) error {
	_, err := r.db.ExecContext(ctx, `DELETE FROM registration_tokens WHERE expires_at <= UTC_TIMESTAMP(6) ORDER BY expires_at LIMIT 1000`)
	return err
}
