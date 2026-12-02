package handler

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"io"
	"net/http"
	"os"
	"path/filepath"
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

type AdminHandler struct {
	repo      *repository.NewsRepository
	cache     *cache.MemoryCache
	uploadDir string
	publicURL string
}

func NewAdminHandler(repo *repository.NewsRepository, memCache *cache.MemoryCache, uploadDir, publicURL string) *AdminHandler {
	return &AdminHandler{
		repo:      repo,
		cache:     memCache,
		uploadDir: uploadDir,
		publicURL: publicURL,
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

// ================= POSTS CRUD =================

func (h *AdminHandler) ListPosts(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	page := queryInt(r, "page", 1)
	limit := queryInt(r, "limit", 50)
	posts, total, err := h.repo.ListPosts(r.Context(), repository.PostFilter{
		Status:       q.Get("status"),
		CategorySlug: q.Get("category"),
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
	IsFeatured    bool     `json:"is_featured"`
	IsRecommended bool     `json:"is_recommended"`
	AuthorID      uint64   `json:"author_id"`
	CategoryID    uint64   `json:"category_id"`
	PublishedAt   string   `json:"published_at"`
	Tags          []string `json:"tags"`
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

	authorID := body.AuthorID
	if authorID == 0 {
		if claims := auth.FromContext(r.Context()); claims != nil {
			authorID = claims.UserID
		}
	}

	pubAt := time.Now().UTC()
	if body.PublishedAt != "" {
		if parsed, err := time.Parse(time.RFC3339, body.PublishedAt); err == nil {
			pubAt = parsed
		}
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
		Status:        firstNonEmpty(body.Status, "draft"),
		IsFeatured:    body.IsFeatured,
		IsRecommended: body.IsRecommended,
		AuthorID:      authorID,
		CategoryID:    body.CategoryID,
		PublishedAt:   pubAt,
	}

	if err := h.repo.CreatePost(r.Context(), art, body.Tags); err != nil {
		writeError(w, http.StatusBadRequest, "CREATE_FAILED", err.Error())
		return
	}
	h.cache.Clear()

	created, _ := h.repo.GetPostByID(r.Context(), art.ID)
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
	if body.Status != "" {
		existing.Status = body.Status
	}
	existing.IsFeatured = body.IsFeatured
	existing.IsRecommended = body.IsRecommended
	if body.AuthorID != 0 {
		existing.AuthorID = body.AuthorID
	}
	if body.CategoryID != 0 {
		existing.CategoryID = body.CategoryID
	}
	if body.PublishedAt != "" {
		if parsed, err := time.Parse(time.RFC3339, body.PublishedAt); err == nil {
			existing.PublishedAt = parsed
		}
	}

	if err := h.repo.UpdatePost(r.Context(), existing, body.Tags); err != nil {
		writeError(w, http.StatusBadRequest, "UPDATE_FAILED", err.Error())
		return
	}
	h.cache.Clear()

	updated, _ := h.repo.GetPostByID(r.Context(), id)
	writeJSON(w, http.StatusOK, updated)
}

func (h *AdminHandler) DeletePost(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseUint(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_ID", "Invalid post ID")
		return
	}
	if err := h.repo.DeletePost(r.Context(), id); err != nil {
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
	if strings.TrimSpace(body.Name) == "" || !strings.Contains(body.Email, "@") {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Name and valid email are required")
		return
	}
	pwd := firstNonEmpty(body.Password, "Sunflower@123")
	hash, err := auth.HashPassword(pwd)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to hash password")
		return
	}
	user := &domain.Author{
		Email:        strings.ToLower(strings.TrimSpace(body.Email)),
		PasswordHash: hash,
		Name:         strings.TrimSpace(body.Name),
		Slug:         util.Slugify(body.Name),
		Role:         firstNonEmpty(body.Role, "Staff Reporter"),
		SystemRole:   firstNonEmpty(body.SystemRole, "author"),
		AvatarURL:    strings.TrimSpace(body.AvatarURL),
		Bio:          strings.TrimSpace(body.Bio),
		Status:       "active",
	}
	if err := h.repo.CreateUser(r.Context(), user); err != nil {
		writeError(w, http.StatusBadRequest, "CREATE_FAILED", err.Error())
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
	var body domain.Author
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	body.ID = id
	body.Status = firstNonEmpty(body.Status, "active")
	if err := h.repo.UpdateUser(r.Context(), &body); err != nil {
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

func (h *AdminHandler) DeleteUser(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseUint(chi.URLParam(r, "id"), 10, 64)
	if err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_ID", "Invalid user ID")
		return
	}
	if err := h.repo.DeleteUser(r.Context(), id); err != nil {
		if errors.Is(err, repository.ErrHasRelations) {
			writeError(w, http.StatusConflict, "USER_HAS_POSTS", "Cannot delete an author who still owns articles")
			return
		}
		writeError(w, http.StatusNotFound, "NOT_FOUND", "User not found")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"deleted": true})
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
