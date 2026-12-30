// Package setup prepares a new installation.
package setup

import (
	"context"
	"crypto/rand"
	"encoding/base64"
	"errors"
	"net/mail"
	"strings"

	"storyweb/backend/internal/auth"
	"storyweb/backend/internal/domain"
	"storyweb/backend/internal/repository"
)

// CreateAdmin adds an administrator and returns the generated password.
func CreateAdmin(ctx context.Context, repo *repository.NewsRepository, email, name string) (string, error) {
	address, err := mail.ParseAddress(strings.TrimSpace(email))
	if err != nil || address.Address != strings.TrimSpace(email) {
		return "", errors.New("a valid email address is required")
	}
	if name = strings.TrimSpace(name); name == "" {
		return "", errors.New("a name is required")
	}
	secret := make([]byte, 18)
	if _, err := rand.Read(secret); err != nil {
		return "", err
	}
	password := base64.RawURLEncoding.EncodeToString(secret)
	hash, err := auth.HashPassword(password)
	if err != nil {
		return "", err
	}
	user := &domain.Author{Email: address.Address, Name: name, PasswordHash: hash, SystemRole: "admin"}
	if err := repo.CreateUser(ctx, user); err != nil {
		return "", err
	}
	return password, nil
}
