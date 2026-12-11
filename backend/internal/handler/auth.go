package handler

import (
	"context"
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/go-chi/chi/v5"
	"sunflower-news/backend/internal/auth"
	"sunflower-news/backend/internal/cache"
	"sunflower-news/backend/internal/domain"
	"sunflower-news/backend/internal/repository"
	"sunflower-news/backend/internal/util"
)

type AuthHandler struct {
	repo     *repository.NewsRepository
	auth     *auth.Manager
	cache    *cache.MemoryCache
	recovery *passwordRecovery
}

type activeAccountKey struct{}

func (h *AuthHandler) RequireActiveAccount(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		claims := auth.FromContext(r.Context())
		user, err := h.repo.GetUserByID(r.Context(), claims.UserID)
		switch {
		case errors.Is(err, repository.ErrNotFound):
			writeError(w, http.StatusUnauthorized, "INVALID_ACCOUNT", "Account no longer exists")
		case err != nil:
			writeError(w, http.StatusServiceUnavailable, "ACCOUNT_UNAVAILABLE", "Could not verify account")
		case user.Status != "active":
			writeError(w, http.StatusForbidden, "ACCOUNT_SUSPENDED", "This account is suspended")
		case claims.SessionVersion != user.SessionVersion:
			h.auth.ClearCookie(w)
			writeError(w, http.StatusUnauthorized, "SESSION_REVOKED", "Your password has changed. Please sign in again.")
		default:
			ctx := auth.WithCurrentRole(r.Context(), user.SystemRole)
			ctx = context.WithValue(ctx, activeAccountKey{}, user)
			next.ServeHTTP(w, r.WithContext(ctx))
		}
	})
}

func NewAuthHandler(repo *repository.NewsRepository, authMgr *auth.Manager, memCache *cache.MemoryCache) *AuthHandler {
	return &AuthHandler{repo: repo, auth: authMgr, cache: memCache, recovery: &passwordRecovery{slots: make(chan struct{}, 8), limits: make(map[string]resetLimit)}}
}

func (h *AuthHandler) Register(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Name     string `json:"name"`
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	body.Name = strings.TrimSpace(body.Name)
	body.Email = strings.ToLower(strings.TrimSpace(body.Email))
	if body.Name == "" || !strings.Contains(body.Email, "@") || len(body.Password) < 8 || len(body.Password) > 72 {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Name, valid email, and password (8 to 72 bytes) are required")
		return
	}

	if _, err := h.repo.GetUserByEmail(r.Context(), body.Email); err == nil {
		writeError(w, http.StatusConflict, "EMAIL_EXISTS", "An account with this email already exists")
		return
	}

	hash, err := auth.HashPassword(body.Password)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to hash password")
		return
	}

	user := &domain.Author{
		Email:        body.Email,
		PasswordHash: hash,
		Name:         body.Name,
		Slug:         util.Slugify(body.Name) + "-" + strconv.FormatInt(time.Now().Unix()%10000, 10),
		Role:         "Reader",
		Bio:          "",
		SystemRole:   "reader",
		Status:       "active",
	}
	if err := h.repo.CreateUser(r.Context(), user); err != nil {
		if errors.Is(err, repository.ErrEmailExists) {
			writeError(w, http.StatusConflict, "EMAIL_EXISTS", "An account with this email already exists")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to create account")
		return
	}

	token, err := h.auth.SignToken(user.ID, user.Email, user.Name, user.SystemRole, user.SessionVersion, 7*24*time.Hour)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to create session token")
		return
	}
	h.auth.SetCookie(w, token, 7*24*3600)

	writeJSON(w, http.StatusCreated, map[string]any{
		"user":  user,
		"token": token,
	})
}

func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}

	user, err := h.repo.GetUserByEmail(r.Context(), body.Email)
	if err != nil || !auth.CheckPassword(user.PasswordHash, body.Password) {
		writeError(w, http.StatusUnauthorized, "INVALID_CREDENTIALS", "Invalid email or password")
		return
	}
	if user.Status != "active" {
		writeError(w, http.StatusForbidden, "ACCOUNT_SUSPENDED", "This account is suspended")
		return
	}

	token, err := h.auth.SignToken(user.ID, user.Email, user.Name, user.SystemRole, user.SessionVersion, 7*24*time.Hour)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to create session token")
		return
	}
	h.auth.SetCookie(w, token, 7*24*3600)

	writeJSON(w, http.StatusOK, map[string]any{
		"user":  user,
		"token": token,
	})
}

func (h *AuthHandler) ChangePassword(w http.ResponseWriter, r *http.Request) {
	var body struct {
		CurrentPassword string `json:"current_password"`
		NewPassword     string `json:"new_password"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	if body.CurrentPassword == "" || len(body.CurrentPassword) > 72 || utf8.RuneCountInString(body.NewPassword) < 8 || len(body.NewPassword) > 72 {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Enter your current password and a new password of at least 8 characters (up to 72 bytes)")
		return
	}
	account := r.Context().Value(activeAccountKey{}).(*domain.Author)
	user, err := h.repo.GetUserByEmail(r.Context(), account.Email)
	if err != nil {
		writeError(w, http.StatusServiceUnavailable, "ACCOUNT_UNAVAILABLE", "Could not verify account")
		return
	}
	if !auth.CheckPassword(user.PasswordHash, body.CurrentPassword) {
		writeError(w, http.StatusBadRequest, "INCORRECT_PASSWORD", "Current password is incorrect")
		return
	}
	if body.CurrentPassword == body.NewPassword {
		writeError(w, http.StatusBadRequest, "PASSWORD_UNCHANGED", "Choose a different password from your current password")
		return
	}
	hash, err := auth.HashPassword(body.NewPassword)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Could not update password")
		return
	}
	if err := h.repo.ChangePassword(r.Context(), user.ID, user.PasswordHash, hash); err != nil {
		if errors.Is(err, repository.ErrConflict) {
			writeError(w, http.StatusConflict, "PASSWORD_CHANGED", "Your account changed. Please sign in again and retry.")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Could not update password")
		return
	}
	h.auth.ClearCookie(w)
	writeJSON(w, http.StatusOK, map[string]bool{"password_changed": true})
}

func (h *AuthHandler) Logout(w http.ResponseWriter, r *http.Request) {
	h.auth.ClearCookie(w)
	writeJSON(w, http.StatusOK, map[string]any{"logged_out": true})
}

func (h *AuthHandler) Me(w http.ResponseWriter, r *http.Request) {
	user, _ := r.Context().Value(activeAccountKey{}).(*domain.Author)
	writeJSON(w, http.StatusOK, user)
}

func (h *AuthHandler) ListBookmarks(w http.ResponseWriter, r *http.Request) {
	claims := auth.FromContext(r.Context())
	ids, err := h.repo.ListBookmarkIDs(r.Context(), claims.UserID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load bookmarks")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"post_ids": nonNil(ids)})
}

func (h *AuthHandler) ToggleBookmark(w http.ResponseWriter, r *http.Request) {
	h.changeBookmark(w, r, nil)
}

func (h *AuthHandler) SetBookmark(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Saved *bool `json:"saved"`
	}
	if err := decodeJSON(r, &body); err != nil || body.Saved == nil {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "A saved boolean is required")
		return
	}
	h.changeBookmark(w, r, body.Saved)
}

func (h *AuthHandler) changeBookmark(w http.ResponseWriter, r *http.Request, savedState *bool) {
	claims := auth.FromContext(r.Context())
	postID, err := strconv.ParseUint(chi.URLParam(r, "postId"), 10, 64)
	if err != nil || postID == 0 {
		writeError(w, http.StatusBadRequest, "INVALID_ID", "Invalid post ID")
		return
	}
	saved, favCount, err := h.repo.ChangeBookmark(r.Context(), claims.UserID, postID, savedState)
	if errors.Is(err, repository.ErrNotFound) {
		writeError(w, http.StatusNotFound, "NOT_FOUND", "Article not found")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to toggle bookmark")
		return
	}
	h.invalidateBookmarkStats()

	writeJSON(w, http.StatusOK, map[string]any{
		"post_id":        postID,
		"saved":          saved,
		"favorite_count": favCount,
	})
}

func (h *AuthHandler) SyncBookmarks(w http.ResponseWriter, r *http.Request) {
	claims := auth.FromContext(r.Context())
	var body struct {
		PostIDs []uint64 `json:"post_ids"`
	}
	if err := decodeJSON(r, &body); err != nil || len(body.PostIDs) > 100 {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	ids, err := h.repo.SyncBookmarks(r.Context(), claims.UserID, body.PostIDs)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to sync bookmarks")
		return
	}
	h.invalidateBookmarkStats()
	writeJSON(w, http.StatusOK, map[string]any{"post_ids": nonNil(ids)})
}

func (h *AuthHandler) ListBookmarkedArticles(w http.ResponseWriter, r *http.Request) {
	claims := auth.FromContext(r.Context())
	posts, err := h.repo.ListBookmarkedArticles(r.Context(), claims.UserID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load bookmarked articles")
		return
	}
	writeJSON(w, http.StatusOK, nonNil(posts))
}

func (h *AuthHandler) ClearBookmarks(w http.ResponseWriter, r *http.Request) {
	claims := auth.FromContext(r.Context())
	if err := h.repo.ClearBookmarks(r.Context(), claims.UserID); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to clear bookmarks")
		return
	}
	h.invalidateBookmarkStats()
	writeJSON(w, http.StatusOK, map[string]bool{"cleared": true})
}

func (h *AuthHandler) invalidateBookmarkStats() {
	h.cache.InvalidatePrefix("public:top-authors:")
	h.cache.InvalidatePrefix("public:home")
}
