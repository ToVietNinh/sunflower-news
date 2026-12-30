package repository

import (
	"context"
	"database/sql"
	"errors"
)

// Only a digest is stored. Locking the account serializes issuance, recovery,
// and authenticated password changes without letting an old link undo a change.
func (r *NewsRepository) CreatePasswordReset(ctx context.Context, email string, digest []byte) (string, error) {
	tx, err := r.db.BeginTxx(ctx, nil)
	if err != nil {
		return "", err
	}
	defer tx.Rollback()
	var account struct {
		ID             uint64
		Email          string
		Status         string
		SessionVersion uint64 `db:"session_version"`
	}
	err = tx.GetContext(ctx, &account, `SELECT id, email, status, session_version FROM users WHERE email = ? FOR UPDATE`, email)
	if errors.Is(err, sql.ErrNoRows) {
		return "", nil
	}
	if err != nil {
		return "", err
	}
	if account.Status != "active" {
		return "", nil
	}
	var coolingDown bool
	if err := tx.GetContext(ctx, &coolingDown, `SELECT EXISTS(SELECT 1 FROM password_reset_tokens WHERE user_id = ? AND requested_at > UTC_TIMESTAMP(6) - INTERVAL 1 MINUTE)`, account.ID); err != nil {
		return "", err
	}
	if coolingDown {
		return "", nil
	}
	_, err = tx.ExecContext(ctx, `INSERT INTO password_reset_tokens (user_id, token_hash, session_version, expires_at, requested_at)
 VALUES (?, ?, ?, UTC_TIMESTAMP(6) + INTERVAL 30 MINUTE, UTC_TIMESTAMP(6))
 ON DUPLICATE KEY UPDATE token_hash = VALUES(token_hash), session_version = VALUES(session_version), expires_at = VALUES(expires_at), requested_at = VALUES(requested_at)`, account.ID, digest, account.SessionVersion)
	if err != nil {
		return "", err
	}
	if err := tx.Commit(); err != nil {
		return "", err
	}
	return account.Email, nil
}

func (r *NewsRepository) ValidPasswordReset(ctx context.Context, digest []byte) (bool, error) {
	var valid bool
	err := r.db.GetContext(ctx, &valid, `SELECT EXISTS(SELECT 1 FROM password_reset_tokens t JOIN users u ON u.id = t.user_id
 WHERE t.token_hash = ? AND t.expires_at > UTC_TIMESTAMP(6) AND t.session_version = u.session_version AND u.status = 'active')`, digest)
	return valid, err
}

func (r *NewsRepository) ResetPassword(ctx context.Context, digest []byte, passwordHash string) error {
	tx, err := r.db.BeginTxx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	var userID uint64
	err = tx.GetContext(ctx, &userID, `SELECT user_id FROM password_reset_tokens WHERE token_hash = ?`, digest)
	if errors.Is(err, sql.ErrNoRows) {
		return ErrNotFound
	}
	if err != nil {
		return err
	}
	var account struct {
		Status         string
		SessionVersion uint64 `db:"session_version"`
	}
	err = tx.GetContext(ctx, &account, `SELECT status, session_version FROM users WHERE id = ? FOR UPDATE`, userID)
	if errors.Is(err, sql.ErrNoRows) {
		return ErrNotFound
	}
	if err != nil {
		return err
	}
	if account.Status != "active" {
		return ErrNotFound
	}
	err = tx.GetContext(ctx, &userID, `SELECT user_id FROM password_reset_tokens WHERE token_hash = ? AND session_version = ? AND expires_at > UTC_TIMESTAMP(6) FOR UPDATE`, digest, account.SessionVersion)
	if errors.Is(err, sql.ErrNoRows) {
		return ErrNotFound
	}
	if err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `UPDATE users SET password_hash = ?, session_version = session_version + 1 WHERE id = ?`, passwordHash, userID); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM password_reset_tokens WHERE user_id = ?`, userID); err != nil {
		return err
	}
	return tx.Commit()
}

func (r *NewsRepository) DeletePasswordReset(ctx context.Context, digest []byte) error {
	_, err := r.db.ExecContext(ctx, `DELETE FROM password_reset_tokens WHERE token_hash = ?`, digest)
	return err
}
