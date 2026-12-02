package handler

import (
	"errors"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"sunflower-news/backend/internal/auth"
	"sunflower-news/backend/internal/cache"
	"sunflower-news/backend/internal/domain"
	"sunflower-news/backend/internal/repository"
	"sunflower-news/backend/internal/util"
)

type AuthHandler struct {
	repo  *repository.NewsRepository
	auth  *auth.Manager
	cache *cache.MemoryCache
}

func NewAuthHandler(repo *repository.NewsRepository, authMgr *auth.Manager, memCache *cache.MemoryCache) *AuthHandler {
	return &AuthHandler{repo: repo, auth: authMgr, cache: memCache}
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
	if body.Name == "" || !strings.Contains(body.Email, "@") || len(body.Password) < 8 {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Name, valid email, and password (min 8 chars) are required")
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
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to create account")
		return
	}

	token, err := h.auth.SignToken(user.ID, user.Email, user.Name, user.SystemRole, 7*24*time.Hour)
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

	token, err := h.auth.SignToken(user.ID, user.Email, user.Name, user.SystemRole, 7*24*time.Hour)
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

func (h *AuthHandler) Logout(w http.ResponseWriter, r *http.Request) {
	h.auth.ClearCookie(w)
	writeJSON(w, http.StatusOK, map[string]any{"logged_out": true})
}

func (h *AuthHandler) Me(w http.ResponseWriter, r *http.Request) {
	claims := auth.FromContext(r.Context())
	if claims == nil {
		writeError(w, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required")
		return
	}
	user, err := h.repo.GetUserByID(r.Context(), claims.UserID)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "User not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load profile")
		return
	}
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
	claims := auth.FromContext(r.Context())
	postID, err := strconv.ParseUint(chi.URLParam(r, "postId"), 10, 64)
	if err != nil || postID == 0 {
		writeError(w, http.StatusBadRequest, "INVALID_ID", "Invalid post ID")
		return
	}
	saved, favCount, err := h.repo.ToggleBookmark(r.Context(), claims.UserID, postID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to toggle bookmark")
		return
	}
	h.cache.InvalidatePrefix("public:top-authors")
	h.cache.InvalidatePrefix("public:home")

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
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	ids, err := h.repo.SyncBookmarks(r.Context(), claims.UserID, body.PostIDs)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to sync bookmarks")
		return
	}
	h.cache.InvalidatePrefix("public:top-authors")
	writeJSON(w, http.StatusOK, map[string]any{"post_ids": nonNil(ids)})
}
