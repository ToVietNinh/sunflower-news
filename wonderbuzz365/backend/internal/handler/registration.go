package handler

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"log/slog"
	"net/http"
	"net/mail"
	"strings"
	"time"
	"unicode/utf8"

	"sunflower-news/backend/internal/auth"
	"sunflower-news/backend/internal/domain"
	"sunflower-news/backend/internal/repository"
	"sunflower-news/backend/internal/util"
)

func (h *AuthHandler) Register(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	var body struct {
		Email string `json:"email"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	email := strings.ToLower(strings.TrimSpace(body.Email))
	address, err := mail.ParseAddress(email)
	if err != nil || address.Address != email || len(email) > 254 {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Enter a valid email address")
		return
	}
	p := h.accountMail
	if !p.configured() {
		writeError(w, http.StatusServiceUnavailable, "EMAIL_UNAVAILABLE", "Verification email is temporarily unavailable. Please try again later.")
		return
	}
	if !p.allow("register:"+resetIP(r), 10, 15*time.Minute) {
		w.Header().Set("Retry-After", "900")
		writeError(w, http.StatusTooManyRequests, "RATE_LIMITED", "Too many requests. Please try again later.")
		return
	}
	select {
	case p.slots <- struct{}{}:
	default:
		writeError(w, http.StatusServiceUnavailable, "EMAIL_UNAVAILABLE", "Verification email is temporarily unavailable. Please try again later.")
		return
	}

	var random [32]byte
	if _, err := rand.Read(random[:]); err != nil {
		<-p.slots
		writeError(w, http.StatusServiceUnavailable, "EMAIL_UNAVAILABLE", "Verification email is temporarily unavailable. Please try again later.")
		return
	}
	token := base64.RawURLEncoding.EncodeToString(random[:])
	digest := sha256.Sum256([]byte(token))
	issued, err := h.repo.IssueRegistration(r.Context(), email, digest[:])
	if err != nil {
		<-p.slots
		slog.Error("could not create email verification link")
		writeError(w, http.StatusServiceUnavailable, "EMAIL_UNAVAILABLE", "Verification email is temporarily unavailable. Please try again later.")
		return
	}
	if issued {
		go func() {
			defer func() { <-p.slots }()
			ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
			defer cancel()
			if err := p.sender.SendEmailVerification(ctx, email, p.baseURL+"/register/verify#token="+token); err != nil {
				slog.Error("verification email delivery failed")
			}
		}()
	} else {
		<-p.slots
	}
	writeJSON(w, http.StatusAccepted, map[string]string{
		"message": "If this email can be used to create an account, you will receive a verification link shortly.",
	})
}

func (h *AuthHandler) VerifyEmail(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	var body struct {
		Token    string `json:"token"`
		Name     string `json:"name"`
		Password string `json:"password"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	if !h.accountMail.allow("verify:"+resetIP(r), 20, 15*time.Minute) {
		w.Header().Set("Retry-After", "900")
		writeError(w, http.StatusTooManyRequests, "RATE_LIMITED", "Too many requests. Please try again later.")
		return
	}
	invalid := func() {
		writeError(w, http.StatusBadRequest, "INVALID_VERIFICATION_LINK", "This verification link is invalid, has expired, or has already been used.")
	}
	decoded, err := base64.RawURLEncoding.Strict().DecodeString(body.Token)
	if err != nil || len(body.Token) != 43 || len(decoded) != 32 {
		invalid()
		return
	}
	name := strings.TrimSpace(body.Name)
	if name == "" || utf8.RuneCountInString(name) > 150 || utf8.RuneCountInString(body.Password) < 8 || len(body.Password) > 72 {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Enter a name of up to 150 characters and a password of at least 8 characters (up to 72 bytes).")
		return
	}

	digest := sha256.Sum256([]byte(body.Token))
	valid, err := h.repo.RegistrationTokenValid(r.Context(), digest[:])
	if err != nil {
		writeError(w, http.StatusServiceUnavailable, "REGISTRATION_UNAVAILABLE", "Could not create account. Please try again.")
		return
	}
	if !valid {
		invalid()
		return
	}
	hash, err := auth.HashPassword(body.Password)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Could not create account. Please try again.")
		return
	}
	var suffix [8]byte
	if _, err := rand.Read(suffix[:]); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Could not create account. Please try again.")
		return
	}
	slug := util.Slugify(name)
	if len(slug) > 140 {
		slug = strings.TrimRight(slug[:140], "-")
	}
	user := &domain.Author{PasswordHash: hash, Name: name, Slug: slug + "-" + hex.EncodeToString(suffix[:]), Role: "Reader"}
	err = h.repo.CompleteRegistration(r.Context(), digest[:], user)
	switch {
	case errors.Is(err, repository.ErrNotFound), errors.Is(err, repository.ErrEmailExists):
		invalid()
	case err != nil:
		slog.Error("could not complete email verification")
		writeError(w, http.StatusServiceUnavailable, "REGISTRATION_UNAVAILABLE", "Could not create account. Please try again.")
	default:
		writeJSON(w, http.StatusCreated, map[string]bool{"email_verified": true})
	}
}
