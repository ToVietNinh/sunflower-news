package handler

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"errors"
	"log/slog"
	"net"
	"net/http"
	"net/mail"
	"net/url"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"sunflower-news/backend/internal/auth"
	"sunflower-news/backend/internal/mailer"
	"sunflower-news/backend/internal/repository"
)

type resetLimit struct {
	count int
	until time.Time
}
type accountMail struct {
	sender  mailer.AccountEmailSender
	baseURL string
	slots   chan struct{}
	mu      sync.Mutex
	limits  map[string]resetLimit
}

func (p *accountMail) allow(key string, maximum int, window time.Duration) bool {
	p.mu.Lock()
	defer p.mu.Unlock()
	now := time.Now()
	if len(p.limits) >= 10000 {
		for k, value := range p.limits {
			if !now.Before(value.until) {
				delete(p.limits, k)
			}
		}
		if len(p.limits) >= 10000 {
			return false
		}
	}
	entry := p.limits[key]
	if !now.Before(entry.until) {
		entry = resetLimit{until: now.Add(window)}
	}
	if entry.count >= maximum {
		return false
	}
	entry.count++
	p.limits[key] = entry
	return true
}

func resetIP(r *http.Request) string {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err == nil {
		return host
	}
	return r.RemoteAddr
}

func (p *accountMail) configured() bool {
	base, err := url.Parse(p.baseURL)
	return p.sender != nil && p.sender.Configured() && err == nil && base.Host != "" && base.User == nil &&
		base.RawQuery == "" && base.Fragment == "" && (base.Scheme == "https" || base.Scheme == "http")
}

func (h *AuthHandler) ConfigureAccountEmail(sender mailer.AccountEmailSender, frontendURL string) {
	h.accountMail = &accountMail{sender: sender, baseURL: strings.TrimRight(frontendURL, "/"), slots: make(chan struct{}, 8), limits: make(map[string]resetLimit)}
}

func (h *AuthHandler) ForgotPassword(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	var body struct {
		Email string `json:"email"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, 400, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	body.Email = strings.ToLower(strings.TrimSpace(body.Email))
	address, err := mail.ParseAddress(body.Email)
	if err != nil || address.Address != body.Email || len(body.Email) > 254 {
		writeError(w, 400, "VALIDATION_ERROR", "Enter a valid email address")
		return
	}
	p := h.accountMail
	if !p.configured() {
		writeError(w, 503, "EMAIL_UNAVAILABLE", "Password reset email is temporarily unavailable. Please try again later.")
		return
	}
	if !p.allow("request:"+resetIP(r), 20, 15*time.Minute) {
		w.Header().Set("Retry-After", "900")
		writeError(w, 429, "RATE_LIMITED", "Too many requests. Please try again later.")
		return
	}
	respond := func() {
		writeJSON(w, 200, map[string]string{"message": "If an active account matches that email, you will receive a password reset link shortly."})
	}
	emailKey := sha256.Sum256([]byte(body.Email))
	if !p.allow("email:"+base64.RawURLEncoding.EncodeToString(emailKey[:]), 1, time.Minute) {
		respond()
		return
	}
	select {
	case p.slots <- struct{}{}:
	default:
		writeError(w, 503, "EMAIL_UNAVAILABLE", "Password reset email is temporarily unavailable. Please try again later.")
		return
	}
	raw := make([]byte, 32)
	if _, err := rand.Read(raw); err != nil {
		<-p.slots
		writeError(w, 503, "EMAIL_UNAVAILABLE", "Please try again later.")
		return
	}
	token := base64.RawURLEncoding.EncodeToString(raw)
	digest := sha256.Sum256([]byte(token))
	recipient, err := h.repo.CreatePasswordReset(r.Context(), body.Email, digest[:])
	if err != nil {
		<-p.slots
		slog.Error("could not create password reset request")
		writeError(w, 503, "EMAIL_UNAVAILABLE", "Password reset email is temporarily unavailable. Please try again later.")
		return
	}
	if recipient == "" {
		<-p.slots
		respond()
		return
	}
	// Delivery happens after the same generic response used for unknown accounts.
	// The fragment keeps the secret out of HTTP paths, referrers and access logs.
	go func() {
		defer func() { <-p.slots }()
		ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
		defer cancel()
		if err := p.sender.SendPasswordReset(ctx, recipient, p.baseURL+"/reset-password#token="+token); err != nil {
			slog.Error("password reset email delivery failed")
			cleanup, done := context.WithTimeout(context.Background(), 3*time.Second)
			defer done()
			_ = h.repo.DeletePasswordReset(cleanup, digest[:])
		}
	}()
	respond()
}

func (h *AuthHandler) ResetPassword(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	if !h.accountMail.allow("reset:"+resetIP(r), 15, 15*time.Minute) {
		w.Header().Set("Retry-After", "900")
		writeError(w, 429, "RATE_LIMITED", "Too many attempts. Please try again later.")
		return
	}
	var body struct {
		Token    string `json:"token"`
		Password string `json:"password"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, 400, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	invalid := func() {
		writeError(w, 400, "INVALID_RESET_LINK", "This reset link is invalid or has expired. Request a new link.")
	}
	decoded, err := base64.RawURLEncoding.DecodeString(body.Token)
	if err != nil || len(decoded) != 32 || len(body.Token) != 43 {
		invalid()
		return
	}
	if utf8.RuneCountInString(body.Password) < 8 || len(body.Password) > 72 {
		writeError(w, 400, "VALIDATION_ERROR", "Use a password of at least 8 characters (up to 72 bytes)")
		return
	}
	digest := sha256.Sum256([]byte(body.Token))
	valid, err := h.repo.ValidPasswordReset(r.Context(), digest[:])
	if err != nil {
		writeError(w, 503, "SERVICE_UNAVAILABLE", "Could not reset your password. Please try again.")
		return
	}
	if !valid {
		invalid()
		return
	}
	hash, err := auth.HashPassword(body.Password)
	if err != nil {
		writeError(w, 500, "INTERNAL_ERROR", "Could not reset your password")
		return
	}
	if err := h.repo.ResetPassword(r.Context(), digest[:], hash); err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			invalid()
			return
		}
		writeError(w, 503, "SERVICE_UNAVAILABLE", "Could not reset your password. Please try again.")
		return
	}
	h.auth.ClearCookie(w)
	writeJSON(w, 200, map[string]bool{"password_reset": true})
}
