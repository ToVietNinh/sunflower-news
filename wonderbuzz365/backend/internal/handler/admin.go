package handler

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/go-chi/chi/v5"
	"sunflower-news/backend/internal/auth"
	"sunflower-news/backend/internal/bench"
	"sunflower-news/backend/internal/cache"
	"sunflower-news/backend/internal/domain"
	"sunflower-news/backend/internal/repository"
	"sunflower-news/backend/internal/util"
)

type AdminHandler struct {
	repo      *repository.NewsRepository
	cache     *cache.MemoryCache
	uploadDir string
	publicURL string
	evaluator *bench.Evaluator
}

func NewAdminHandler(repo *repository.NewsRepository, memCache *cache.MemoryCache, uploadDir, publicURL string, evaluator *bench.Evaluator) *AdminHandler {
	return &AdminHandler{
		repo:      repo,
		cache:     memCache,
		uploadDir: uploadDir,
		publicURL: publicURL,
		evaluator: evaluator,
	}
}

func (h *AdminHandler) GetStats(w http.ResponseWriter, r *http.Request) {
	stats, err := h.repo.GetAdminStats(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load admin stats")
		return
	}
	writeJSON(w, http.StatusOK, stats)
}

func actorID(r *http.Request) uint64 { return auth.FromContext(r.Context()).UserID }

// authorScope returns the caller's ID when they may change only their own articles, or 0.
func authorScope(r *http.Request) uint64 {
	claims := auth.FromContext(r.Context())
	if claims.SystemRole == "author" {
		return claims.UserID
	}
	return 0
}

// ================= POSTS CRUD =================

func (h *AdminHandler) ListPosts(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	page := queryInt(r, "page", 1)
	limit := queryInt(r, "limit", 50)
	posts, total, err := h.repo.ListPosts(r.Context(), repository.PostFilter{
		Status:       q.Get("status"),
		CategorySlug: q.Get("category"),
		Sort:         q.Get("sort"),
		Query:        q.Get("q"),
		Page:         page,
		Limit:        limit,
	})
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to list posts")
		return
	}
	writeJSONWithMeta(w, http.StatusOK, nonNil(posts), makeMeta(page, limit, total))
}

func (h *AdminHandler) GetPost(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseUint(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_ID", "Invalid post ID")
		return
	}
	post, err := h.repo.GetPostByID(r.Context(), id)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Post not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load post")
		return
	}
	writeJSON(w, http.StatusOK, post)
}

type postUpsertPayload struct {
	SEOTitle      *string  `json:"seoTitle"`
	Title         string   `json:"title"`
	Slug          string   `json:"slug"`
	Excerpt       string   `json:"excerpt"`
	ContentHTML   string   `json:"content_html"`
	FeaturedImage string   `json:"featured_image"`
	ImageCaption  string   `json:"image_caption"`
	Format        string   `json:"format"`
	VideoDuration string   `json:"video_duration"`
	VideoURL      string   `json:"video_url"`
	Status        string   `json:"status"`
	IsFeatured    *bool    `json:"is_featured"`
	IsRecommended *bool    `json:"is_recommended"`
	AuthorID      uint64   `json:"author_id"`
	CategoryID    uint64   `json:"category_id"`
	PublishedAt   string   `json:"published_at"`
	Tags          []string `json:"tags"`
}

const errAuthorEdit = "Authors may edit only their own articles, and cannot unpublish them"

// authorPublishTime ignores the date an author sends. Articles count towards the month they
// are published in, so authors cannot place one in another month.
func authorPublishTime() time.Time { return time.Now().UTC().Truncate(time.Second) }

func postPublishTime(w http.ResponseWriter, raw, status string, current time.Time) (time.Time, bool) {
	switch status {
	case "draft", "published", "scheduled":
	default:
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Invalid publication status")
		return time.Time{}, false
	}
	suppliedTime := current
	if raw != "" {
		parsed, err := time.Parse(time.RFC3339, raw)
		if err != nil {
			writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Invalid publication time")
			return time.Time{}, false
		}
		suppliedTime = parsed.UTC()
	}
	if status == "scheduled" && !suppliedTime.After(time.Now()) {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Scheduled articles require a future publication time")
		return time.Time{}, false
	}
	return suppliedTime, true
}

func (h *AdminHandler) postSaveError(w http.ResponseWriter, r *http.Request, slug, code string, err error) {
	if !repository.IsPostSlugConflict(err) {
		writeError(w, http.StatusBadRequest, code, err.Error())
		return
	}
	conflict := apiError{
		Code:    "POST_SLUG_TAKEN",
		Message: "Another article already uses this URL. Choose a different URL slug or edit the existing article.",
	}
	// The failed transaction has rolled back. Only link to a post this user can edit.
	owner := authorScope(r)
	if post, lookupErr := h.repo.GetPostBySlug(r.Context(), slug); lookupErr == nil && (owner == 0 || post.AuthorID == owner) {
		conflict.ExistingPostID = post.ID
	}
	writeAPIError(w, http.StatusConflict, conflict)
}

func (h *AdminHandler) CreatePost(w http.ResponseWriter, r *http.Request) {
	var body postUpsertPayload
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	if strings.TrimSpace(body.Title) == "" || body.CategoryID == 0 {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Title and category_id are required")
		return
	}

	status := firstNonEmpty(body.Status, "draft")
	owner := authorScope(r)
	featured := body.IsFeatured != nil && *body.IsFeatured
	recommended := body.IsRecommended != nil && *body.IsRecommended
	if owner != 0 && body.AuthorID != 0 && body.AuthorID != owner {
		writeError(w, http.StatusForbidden, "FORBIDDEN", "Authors may create only their own articles")
		return
	}
	authorID := body.AuthorID
	if authorID == 0 {
		authorID = auth.FromContext(r.Context()).UserID
	}
	pubAt, ok := postPublishTime(w, body.PublishedAt, status, time.Now().UTC())
	if !ok {
		return
	}
	if owner != 0 && status == "published" {
		pubAt = authorPublishTime()
	}

	art := &domain.Article{
		Title:         strings.TrimSpace(body.Title),
		Slug:          util.Slugify(firstNonEmpty(body.Slug, body.Title)),
		Excerpt:       strings.TrimSpace(body.Excerpt),
		ContentHTML:   body.ContentHTML,
		FeaturedImage: strings.TrimSpace(body.FeaturedImage),
		ImageCaption:  strings.TrimSpace(body.ImageCaption),
		Format:        firstNonEmpty(body.Format, "article"),
		VideoDuration: strings.TrimSpace(body.VideoDuration),
		VideoURL:      strings.TrimSpace(body.VideoURL),
		Status:        status,
		IsFeatured:    featured,
		IsRecommended: recommended,
		AuthorID:      authorID,
		CategoryID:    body.CategoryID,
		PublishedAt:   pubAt,
	}

	if body.SEOTitle != nil {
		art.SEOTitle = strings.TrimSpace(*body.SEOTitle)
	}

	if err := h.repo.CreatePost(r.Context(), art, body.Tags); err != nil {
		h.postSaveError(w, r, art.Slug, "CREATE_FAILED", err)
		return
	}
	h.cache.Clear()

	created, err := h.repo.GetPostByID(r.Context(), art.ID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "POST_SAVED", "The article was saved. Reload the articles list to view it.")
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

func (h *AdminHandler) UpdatePost(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseUint(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_ID", "Invalid post ID")
		return
	}
	existing, err := h.repo.GetPostByID(r.Context(), id)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Post not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load post")
		return
	}

	var body postUpsertPayload
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	owner := authorScope(r)
	status := firstNonEmpty(body.Status, existing.Status)
	if owner != 0 && (existing.AuthorID != owner || (existing.Status == "published" && status != "published") ||
		(body.AuthorID != 0 && body.AuthorID != owner)) {
		writeError(w, http.StatusForbidden, "FORBIDDEN", errAuthorEdit)
		return
	}
	pubAt, ok := postPublishTime(w, body.PublishedAt, status, existing.PublishedAt)
	if !ok {
		return
	}
	// The repository keeps the original time if the article is already live.
	if owner != 0 && status == "published" {
		pubAt = authorPublishTime()
	}

	if body.SEOTitle != nil {
		existing.SEOTitle = strings.TrimSpace(*body.SEOTitle)
	}

	if strings.TrimSpace(body.Title) != "" {
		existing.Title = strings.TrimSpace(body.Title)
	}
	if strings.TrimSpace(body.Slug) != "" {
		existing.Slug = util.Slugify(body.Slug)
	}
	if body.Excerpt != "" {
		existing.Excerpt = strings.TrimSpace(body.Excerpt)
	}
	if body.ContentHTML != "" {
		existing.ContentHTML = body.ContentHTML
		existing.ReadingTimeMin = util.EstimateReadingTime(body.ContentHTML)
	}
	if body.FeaturedImage != "" {
		existing.FeaturedImage = strings.TrimSpace(body.FeaturedImage)
	}
	existing.ImageCaption = strings.TrimSpace(body.ImageCaption)
	if body.Format != "" {
		existing.Format = body.Format
	}
	existing.VideoDuration = strings.TrimSpace(body.VideoDuration)
	existing.VideoURL = strings.TrimSpace(body.VideoURL)
	existing.Status = status
	if body.IsFeatured != nil {
		existing.IsFeatured = *body.IsFeatured
	}
	if body.IsRecommended != nil {
		existing.IsRecommended = *body.IsRecommended
	}
	if body.AuthorID != 0 {
		existing.AuthorID = body.AuthorID
	}
	if body.CategoryID != 0 {
		existing.CategoryID = body.CategoryID
	}
	existing.PublishedAt = pubAt

	if err := h.repo.UpdatePost(r.Context(), actorID(r), existing, body.Tags, owner); err != nil {
		if errors.Is(err, repository.ErrForbidden) {
			writeError(w, http.StatusForbidden, "FORBIDDEN", errAuthorEdit)
			return
		}
		h.postSaveError(w, r, existing.Slug, "UPDATE_FAILED", err)
		return
	}
	h.cache.Clear()

	updated, err := h.repo.GetPostByID(r.Context(), id)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "POST_SAVED", "The article was saved. Reload the articles list to view it.")
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

func (h *AdminHandler) DeletePost(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseUint(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_ID", "Invalid post ID")
		return
	}
	if err := h.repo.DeletePost(r.Context(), actorID(r), id, authorScope(r)); err != nil {
		if errors.Is(err, repository.ErrForbidden) {
			writeError(w, http.StatusForbidden, "FORBIDDEN", "Authors may delete only their own articles")
			return
		}
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Post not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to delete post")
		return
	}
	h.cache.Clear()
	writeJSON(w, http.StatusOK, map[string]any{"deleted": true})
}

// ================= CATEGORIES CRUD =================

func (h *AdminHandler) ListCategories(w http.ResponseWriter, r *http.Request) {
	cats, err := h.repo.ListCategories(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load categories")
		return
	}
	writeJSON(w, http.StatusOK, cats)
}

func (h *AdminHandler) CreateCategory(w http.ResponseWriter, r *http.Request) {
	var body domain.Category
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	if strings.TrimSpace(body.Name) == "" {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Category name is required")
		return
	}
	body.Slug = util.Slugify(firstNonEmpty(body.Slug, body.Name))
	if body.SortOrder <= 0 {
		body.SortOrder = 1
	}
	if err := h.repo.CreateCategory(r.Context(), &body); err != nil {
		writeError(w, http.StatusBadRequest, "CREATE_FAILED", err.Error())
		return
	}
	h.cache.Clear()
	writeJSON(w, http.StatusCreated, body)
}

func (h *AdminHandler) UpdateCategory(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseUint(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_ID", "Invalid category ID")
		return
	}
	var body domain.Category
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	body.ID = id
	body.Slug = util.Slugify(firstNonEmpty(body.Slug, body.Name))
	if err := h.repo.UpdateCategory(r.Context(), &body); err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Category not found")
			return
		}
		writeError(w, http.StatusBadRequest, "UPDATE_FAILED", err.Error())
		return
	}
	h.cache.Clear()
	writeJSON(w, http.StatusOK, body)
}

func (h *AdminHandler) DeleteCategory(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseUint(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_ID", "Invalid category ID")
		return
	}
	if err := h.repo.DeleteCategory(r.Context(), id); err != nil {
		if errors.Is(err, repository.ErrHasRelations) {
			writeError(w, http.StatusConflict, "CATEGORY_IN_USE", "Cannot delete a category that still has articles")
			return
		}
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Category not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to delete category")
		return
	}
	h.cache.Clear()
	writeJSON(w, http.StatusOK, map[string]any{"deleted": true})
}

// ================= AD SLOTS =================

func (h *AdminHandler) ListAdSlots(w http.ResponseWriter, r *http.Request) {
	slots, err := h.repo.ListAdSlots(r.Context(), r.URL.Query().Get("page"), false)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load ad slots")
		return
	}
	writeJSON(w, http.StatusOK, slots)
}

func (h *AdminHandler) UpdateAdSlot(w http.ResponseWriter, r *http.Request) {
	slotID := chi.URLParam(r, "slotId")
	var body struct {
		Provider string `json:"provider"`
		Enabled  bool   `json:"enabled"`
		Code     string `json:"code"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	slot := &domain.AdSlot{
		SlotID:   slotID,
		Provider: firstNonEmpty(body.Provider, "Google AdSense"),
		Enabled:  body.Enabled,
		Code:     body.Code,
	}
	if err := h.repo.UpdateAdSlot(r.Context(), slot); err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Ad slot not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to update ad slot")
		return
	}
	writeJSON(w, http.StatusOK, slot)
}

// ================= SUBSCRIBERS, STATIC PAGES, USERS, CONTACTS =================

func (h *AdminHandler) ListSubscribers(w http.ResponseWriter, r *http.Request) {
	list, err := h.repo.ListSubscribers(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load subscribers")
		return
	}
	writeJSON(w, http.StatusOK, nonNil(list))
}

func (h *AdminHandler) AddSubscriber(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Email string `json:"email"`
	}
	if err := decodeJSON(r, &body); err != nil || !strings.Contains(body.Email, "@") {
		writeError(w, http.StatusBadRequest, "INVALID_EMAIL", "Valid email is required")
		return
	}
	if err := h.repo.SubscribeNewsletter(r.Context(), body.Email, "Added by Admin"); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to add subscriber")
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{"email": strings.ToLower(strings.TrimSpace(body.Email))})
}

func (h *AdminHandler) ToggleSubscriber(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseUint(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_ID", "Invalid subscriber ID")
		return
	}
	if err := h.repo.ToggleSubscriberStatus(r.Context(), id); err != nil {
		writeError(w, http.StatusNotFound, "NOT_FOUND", "Subscriber not found")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"toggled": true})
}

func (h *AdminHandler) DeleteSubscriber(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseUint(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_ID", "Invalid subscriber ID")
		return
	}
	if err := h.repo.DeleteSubscriber(r.Context(), id); err != nil {
		writeError(w, http.StatusNotFound, "NOT_FOUND", "Subscriber not found")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"deleted": true})
}

func (h *AdminHandler) ListStaticPages(w http.ResponseWriter, r *http.Request) {
	pages, err := h.repo.ListStaticPages(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load static pages")
		return
	}
	writeJSON(w, http.StatusOK, nonNil(pages))
}

func (h *AdminHandler) UpsertStaticPage(w http.ResponseWriter, r *http.Request) {
	slug := util.Slugify(chi.URLParam(r, "slug"))
	var body domain.StaticPage
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	body.Slug = slug
	if err := h.repo.UpsertStaticPage(r.Context(), &body); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to save static page")
		return
	}
	writeJSON(w, http.StatusOK, body)
}

func (h *AdminHandler) ListUsers(w http.ResponseWriter, r *http.Request) {
	users, err := h.repo.ListUsers(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load users")
		return
	}
	writeJSON(w, http.StatusOK, nonNil(users))
}

func (h *AdminHandler) ListPostAuthors(w http.ResponseWriter, r *http.Request) {
	users, err := h.repo.ListPostAuthors(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load article authors")
		return
	}
	writeJSON(w, http.StatusOK, nonNil(users))
}

func (h *AdminHandler) CreateUser(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Name       string `json:"name"`
		Email      string `json:"email"`
		Password   string `json:"password"`
		Role       string `json:"role"`
		SystemRole string `json:"system_role"`
		AvatarURL  string `json:"avatar_url"`
		Bio        string `json:"bio"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	name := strings.TrimSpace(body.Name)
	email := strings.ToLower(strings.TrimSpace(body.Email))
	if name == "" || !strings.Contains(email, "@") {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Name and valid email are required")
		return
	}
	sysRole := firstNonEmpty(strings.ToLower(strings.TrimSpace(body.SystemRole)), "author")
	switch sysRole {
	case "admin", "editor", "author", "reader":
	default:
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Invalid system role")
		return
	}
	// Otherwise an author could create an admin account and use it to get around their limits.
	if authorScope(r) != 0 && sysRole != "author" && sysRole != "reader" {
		writeError(w, http.StatusForbidden, "FORBIDDEN", "Authors may add only authors and readers")
		return
	}
	if _, err := h.repo.GetUserByEmail(r.Context(), email); err == nil {
		writeError(w, http.StatusConflict, "EMAIL_EXISTS", "A user with this email already exists")
		return
	}
	if len(body.Password) < 12 || len(body.Password) > 72 || strings.TrimSpace(body.Password) == "" {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "A password of 12 to 72 bytes is required")
		return
	}
	hash, err := auth.HashPassword(body.Password)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to hash password")
		return
	}
	user := &domain.Author{
		Email:        email,
		PasswordHash: hash,
		Name:         name,
		Slug:         util.Slugify(name),
		Role:         firstNonEmpty(body.Role, "Staff Reporter"),
		SystemRole:   sysRole,
		AvatarURL:    strings.TrimSpace(body.AvatarURL),
		Bio:          strings.TrimSpace(body.Bio),
		Status:       "active",
	}
	if err := h.repo.AddMember(r.Context(), actorID(r), user); err != nil {
		if errors.Is(err, repository.ErrEmailExists) {
			writeError(w, http.StatusConflict, "EMAIL_EXISTS", "A user with this email already exists")
			return
		}
		if errors.Is(err, repository.ErrConflict) {
			writeError(w, http.StatusConflict, "CONFLICT", "A user with these details already exists")
			return
		}
		writeError(w, http.StatusInternalServerError, "CREATE_FAILED", "Failed to create team member")
		return
	}
	writeJSON(w, http.StatusCreated, user)
}

func (h *AdminHandler) UpdateUser(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseUint(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_ID", "Invalid user ID")
		return
	}
	if id == auth.FromContext(r.Context()).UserID {
		writeError(w, http.StatusForbidden, "SELF_MANAGEMENT_FORBIDDEN", "You cannot change your own account in Team & Roles")
		return
	}
	var body domain.Author
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	body.ID = id
	body.Status = firstNonEmpty(body.Status, "active")
	if err := h.repo.UpdateUser(r.Context(), actorID(r), &body); err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "User not found")
			return
		}
		writeError(w, http.StatusBadRequest, "UPDATE_FAILED", err.Error())
		return
	}
	h.cache.InvalidatePrefix("public:top-authors")
	writeJSON(w, http.StatusOK, body)
}

func (h *AdminHandler) UpdateUserRole(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseUint(chi.URLParam(r, "id"), 10, 64)
	if err != nil || id == 0 {
		writeError(w, http.StatusBadRequest, "INVALID_ID", "Invalid user ID")
		return
	}
	if id == auth.FromContext(r.Context()).UserID {
		writeError(w, http.StatusForbidden, "SELF_MANAGEMENT_FORBIDDEN", "You cannot change your own role")
		return
	}
	var body struct {
		Role string `json:"system_role"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	switch body.Role {
	case "admin", "editor", "author", "reader":
	default:
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Invalid system role")
		return
	}
	if err := h.repo.UpdateUserRole(r.Context(), actorID(r), id, body.Role); err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "User not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "UPDATE_FAILED", "Could not update the system role")
		return
	}
	h.cache.InvalidatePrefix("public:top-authors")
	writeJSON(w, http.StatusOK, body)
}

const (
	maxNameLength      = 150
	maxBioLength       = 500
	maxAvatarURLLength = 512
)

func (h *AdminHandler) UpdateUserProfile(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseUint(chi.URLParam(r, "id"), 10, 64)
	if err != nil || id == 0 {
		writeError(w, http.StatusBadRequest, "INVALID_ID", "Invalid user ID")
		return
	}
	claims := auth.FromContext(r.Context())
	if claims.SystemRole != "admin" && claims.UserID != id {
		writeError(w, http.StatusForbidden, "FORBIDDEN", "You can edit only your own profile")
		return
	}
	var body repository.MemberProfile
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	body.Name = strings.Join(strings.Fields(body.Name), " ")
	body.Bio = strings.TrimSpace(body.Bio)
	body.AvatarURL = strings.TrimSpace(body.AvatarURL)
	switch {
	case body.Name == "" || utf8.RuneCountInString(body.Name) > maxNameLength:
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Enter a name of up to 150 characters")
		return
	case utf8.RuneCountInString(body.Bio) > maxBioLength:
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "The bio can have up to 500 characters")
		return
	case !validAvatarURL(body.AvatarURL):
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Upload a photo or use an HTTP or HTTPS address")
		return
	}
	if err := h.repo.UpdateUserProfile(r.Context(), claims.UserID, id, body); err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "User not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "UPDATE_FAILED", "Could not update the profile")
		return
	}
	// The name and photo appear on articles, the home page and author pages.
	h.cache.Clear()
	writeJSON(w, http.StatusOK, body)
}

// An empty address means no photo.
func validAvatarURL(raw string) bool {
	if raw == "" {
		return true
	}
	if utf8.RuneCountInString(raw) > maxAvatarURLLength {
		return false
	}
	if strings.HasPrefix(raw, "/uploads/") {
		return true
	}
	parsed, err := url.Parse(raw)
	return err == nil && (parsed.Scheme == "https" || parsed.Scheme == "http") && parsed.Host != ""
}

func (h *AdminHandler) DeleteUser(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseUint(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_ID", "Invalid user ID")
		return
	}
	if id == auth.FromContext(r.Context()).UserID {
		writeError(w, http.StatusForbidden, "SELF_MANAGEMENT_FORBIDDEN", "You cannot remove your own account")
		return
	}
	if err := h.repo.DeleteUser(r.Context(), actorID(r), id); err != nil {
		if errors.Is(err, repository.ErrHasRelations) {
			writeError(w, http.StatusConflict, "USER_HAS_POSTS", "Cannot delete an author who still owns articles")
			return
		}
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "User not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "DELETE_FAILED", "Could not delete the user")
		return
	}
	h.cache.Clear()
	writeJSON(w, http.StatusOK, map[string]any{"deleted": true})
}

const auditPageSize = 50

func (h *AdminHandler) ListAuditLog(w http.ResponseWriter, r *http.Request) {
	var before uint64
	if raw := r.URL.Query().Get("before"); raw != "" {
		var err error
		if before, err = strconv.ParseUint(raw, 10, 64); err != nil || before == 0 {
			writeError(w, http.StatusBadRequest, "INVALID_CURSOR", "Invalid history position")
			return
		}
	}
	// One extra row shows whether an older page exists.
	entries, err := h.repo.ListAuditEntries(r.Context(), before, auditPageSize+1)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load change history")
		return
	}
	hasMore := len(entries) > auditPageSize
	if hasMore {
		entries = entries[:auditPageSize]
	}
	writeJSON(w, http.StatusOK, map[string]any{"entries": entries, "has_more": hasMore})
}

func (h *AdminHandler) ListContacts(w http.ResponseWriter, r *http.Request) {
	list, err := h.repo.ListContactMessages(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load contact messages")
		return
	}
	writeJSON(w, http.StatusOK, nonNil(list))
}

// ================= MEDIA UPLOAD =================

func (h *AdminHandler) UploadMedia(w http.ResponseWriter, r *http.Request) {
	if err := r.ParseMultipartForm(10 << 20); err != nil {
		writeError(w, http.StatusBadRequest, "UPLOAD_TOO_LARGE", "Max upload size is 10MB")
		return
	}
	file, header, err := r.FormFile("file")
	if err != nil {
		writeError(w, http.StatusBadRequest, "MISSING_FILE", "Multipart form field 'file' is required")
		return
	}
	defer file.Close()

	ext := strings.ToLower(filepath.Ext(header.Filename))
	switch ext {
	case ".jpg", ".jpeg", ".png", ".webp", ".gif":
	default:
		writeError(w, http.StatusBadRequest, "INVALID_FILE_TYPE", "Allowed extensions: .jpg, .jpeg, .png, .webp, .gif")
		return
	}

	subDir := time.Now().Format("2006/01")
	targetDir := filepath.Join(h.uploadDir, subDir)
	if err := os.MkdirAll(targetDir, 0o755); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to prepare upload directory")
		return
	}

	randBytes := make([]byte, 8)
	_, _ = rand.Read(randBytes)
	fileName := hex.EncodeToString(randBytes) + ext
	destPath := filepath.Join(targetDir, fileName)

	dst, err := os.Create(destPath)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to save file")
		return
	}
	defer dst.Close()

	if _, err := io.Copy(dst, file); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to write file")
		return
	}

	relURL := "/uploads/" + filepath.ToSlash(filepath.Join(subDir, fileName))
	writeJSON(w, http.StatusCreated, map[string]any{
		"path": relURL,
		"url":  h.publicURL + relURL,
	})
}

func firstNonEmpty(a, b string) string {
	if strings.TrimSpace(a) != "" {
		return strings.TrimSpace(a)
	}
	return b
}

type evaluatePostPayload struct {
	Title       string `json:"title"`
	Excerpt     string `json:"excerpt"`
	ContentHTML string `json:"content_html"`
}

func (h *AdminHandler) PreviewPost(w http.ResponseWriter, r *http.Request) {
	var body struct {
		ContentHTML string `json:"content_html"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid article content")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"content_html": util.SanitizeEditorialHTML(body.ContentHTML)})
}

func (h *AdminHandler) EvaluatePost(w http.ResponseWriter, r *http.Request) {
	if h.evaluator == nil {
		writeError(w, http.StatusServiceUnavailable, "BENCH_UNAVAILABLE", "Article quality evaluator is not configured")
		return
	}

	var p evaluatePostPayload
	if err := decodeJSON(r, &p); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}

	plain := util.StripHTML(util.SanitizeEditorialHTML(p.ContentHTML))
	if len([]rune(strings.TrimSpace(plain))) < 20 {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Article content must be at least 20 characters before evaluating")
		return
	}

	title := strings.TrimSpace(p.Title)
	if title == "" {
		title = "Untitled Article"
	}

	result, err := h.evaluator.Evaluate(r.Context(), title, p.Excerpt, plain)
	if err != nil {
		if errors.Is(err, bench.ErrUpstreamUnavailable) {
			writeError(w, http.StatusBadGateway, "BENCH_UNAVAILABLE", "Could not reach the article quality evaluator")
			return
		}
		if errors.Is(err, bench.ErrInvalidJudgeResponse) {
			writeError(w, http.StatusBadGateway, "INVALID_EVALUATION", err.Error())
			return
		}
		writeError(w, http.StatusInternalServerError, "EVALUATION_FAILED", "Could not evaluate the article")
		return
	}

	writeJSON(w, http.StatusOK, result)
}
