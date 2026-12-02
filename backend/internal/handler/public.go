package handler

import (
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jmoiron/sqlx"
	"sunflower-news/backend/internal/cache"
	"sunflower-news/backend/internal/domain"
	"sunflower-news/backend/internal/repository"
)

type PublicHandler struct {
	db    *sqlx.DB
	repo  *repository.NewsRepository
	cache *cache.MemoryCache
	views *cache.ViewBuffer
}

func NewPublicHandler(db *sqlx.DB, repo *repository.NewsRepository, memCache *cache.MemoryCache, viewBuf *cache.ViewBuffer) *PublicHandler {
	return &PublicHandler{
		db:    db,
		repo:  repo,
		cache: memCache,
		views: viewBuf,
	}
}

func (h *PublicHandler) Health(w http.ResponseWriter, r *http.Request) {
	if err := h.db.PingContext(r.Context()); err != nil {
		writeError(w, http.StatusServiceUnavailable, "DB_UNAVAILABLE", "MySQL ping failed")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status": "ok",
		"time":   time.Now().UTC().Format(time.RFC3339),
	})
}

func (h *PublicHandler) GetHome(w http.ResponseWriter, r *http.Request) {
	const cacheKey = "public:home"
	if cached, ok := h.cache.Get(cacheKey); ok {
		writeJSON(w, http.StatusOK, cached)
		return
	}

	ctx := r.Context()
	allPublished, _, err := h.repo.ListPosts(ctx, repository.PostFilter{Status: "published", Limit: 50})
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load homepage feed")
		return
	}
	categories, err := h.repo.ListCategories(ctx)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load categories")
		return
	}
	trending, _, err := h.repo.ListPosts(ctx, repository.PostFilter{Status: "published", Sort: "trending", Limit: 5})
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load trending stories")
		return
	}
	topAuthors, err := h.repo.GetTopAuthors(ctx, "favorites")
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load top authors")
		return
	}

	var hero *domain.Article
	for i := range allPublished {
		if allPublished[i].IsFeatured {
			cp := allPublished[i]
			hero = &cp
			break
		}
	}
	if hero == nil && len(allPublished) > 0 {
		cp := allPublished[0]
		hero = &cp
	}

	var latest, recommended, localNews, education, innovation, videos, foodTravel []domain.Article
	for _, a := range allPublished {
		if hero == nil || a.ID != hero.ID {
			if len(latest) < 6 {
				latest = append(latest, a)
			}
			if a.IsRecommended && len(recommended) < 6 {
				recommended = append(recommended, a)
			}
		}
		switch a.Category.Slug {
		case "local-news":
			if len(localNews) < 6 {
				localNews = append(localNews, a)
			}
		case "education":
			if len(education) < 5 {
				education = append(education, a)
			}
		case "innovation":
			if len(innovation) < 5 {
				innovation = append(innovation, a)
			}
		case "food-travel":
			if len(foodTravel) < 5 {
				foodTravel = append(foodTravel, a)
			}
		}
		if a.Format == "video" && len(videos) < 5 {
			videos = append(videos, a)
		}
	}

	payload := domain.HomePageData{
		HeroFeatured: hero,
		Latest:       nonNil(latest),
		Recommended:  nonNil(recommended),
		LocalNews:    nonNil(localNews),
		Education:    nonNil(education),
		Innovation:   nonNil(innovation),
		LatestVideos: nonNil(videos),
		FoodTravel:   nonNil(foodTravel),
		Trending:     nonNil(trending),
		Categories:   categories,
		TopAuthors:   topAuthors,
	}

	h.cache.Set(cacheKey, payload, 45*time.Second)
	writeJSON(w, http.StatusOK, payload)
}

func (h *PublicHandler) ListPosts(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	page := queryInt(r, "page", 1)
	limit := queryInt(r, "limit", 12)

	var featuredPtr, recPtr *bool
	if q.Get("featured") == "true" {
		t := true
		featuredPtr = &t
	}
	if q.Get("recommended") == "true" {
		t := true
		recPtr = &t
	}

	posts, total, err := h.repo.ListPosts(r.Context(), repository.PostFilter{
		Status:       "published",
		CategorySlug: q.Get("category"),
		AuthorSlug:   q.Get("author"),
		TagSlug:      q.Get("tag"),
		Format:       q.Get("format"),
		Featured:     featuredPtr,
		Recommended:  recPtr,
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

func (h *PublicHandler) GetPostBySlug(w http.ResponseWriter, r *http.Request) {
	slug := chi.URLParam(r, "slug")
	article, err := h.repo.GetPostBySlug(r.Context(), slug)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Article not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to fetch article")
		return
	}
	if article.Status != "published" {
		writeError(w, http.StatusNotFound, "NOT_FOUND", "Article not published")
		return
	}

	relatedRaw, _, _ := h.repo.ListPosts(r.Context(), repository.PostFilter{
		Status:       "published",
		CategorySlug: article.Category.Slug,
		Limit:        6,
	})
	related := make([]domain.Article, 0, 4)
	for _, a := range relatedRaw {
		if a.ID != article.ID && len(related) < 4 {
			related = append(related, a)
		}
	}

	trendingRaw, _, _ := h.repo.ListPosts(r.Context(), repository.PostFilter{
		Status: "published",
		Sort:   "trending",
		Limit:  6,
	})
	trending := make([]domain.Article, 0, 5)
	for _, a := range trendingRaw {
		if a.ID != article.ID && len(trending) < 5 {
			trending = append(trending, a)
		}
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"article":  article,
		"related":  related,
		"trending": trending,
	})
}

func (h *PublicHandler) RecordPostView(w http.ResponseWriter, r *http.Request) {
	slug := chi.URLParam(r, "slug")
	article, err := h.repo.GetPostBySlug(r.Context(), slug)
	if err != nil {
		writeError(w, http.StatusNotFound, "NOT_FOUND", "Article not found")
		return
	}
	h.views.Inc(article.ID)
	writeJSON(w, http.StatusAccepted, map[string]any{"recorded": true})
}

func (h *PublicHandler) ListCategories(w http.ResponseWriter, r *http.Request) {
	const cacheKey = "public:categories"
	if cached, ok := h.cache.Get(cacheKey); ok {
		writeJSON(w, http.StatusOK, cached)
		return
	}
	cats, err := h.repo.ListCategories(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load categories")
		return
	}
	h.cache.Set(cacheKey, cats, 60*time.Second)
	writeJSON(w, http.StatusOK, cats)
}

func (h *PublicHandler) GetCategoryBySlug(w http.ResponseWriter, r *http.Request) {
	slug := chi.URLParam(r, "slug")
	page := queryInt(r, "page", 1)
	limit := queryInt(r, "limit", 12)

	cat, err := h.repo.GetCategoryBySlug(r.Context(), slug)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Category not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load category")
		return
	}
	siblings, _ := h.repo.ListCategories(r.Context())
	posts, total, err := h.repo.ListPosts(r.Context(), repository.PostFilter{
		Status:       "published",
		CategorySlug: slug,
		Page:         page,
		Limit:        limit,
	})
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load category posts")
		return
	}

	featured := posts
	if len(featured) > 3 {
		featured = posts[:3]
	}

	writeJSONWithMeta(w, http.StatusOK, map[string]any{
		"category":           cat,
		"sibling_categories": siblings,
		"featured":           nonNil(featured),
		"articles":           nonNil(posts),
		"total":              total,
	}, makeMeta(page, limit, total))
}

func (h *PublicHandler) Search(w http.ResponseWriter, r *http.Request) {
	q := strings.TrimSpace(r.URL.Query().Get("q"))
	cat := r.URL.Query().Get("category")
	page := queryInt(r, "page", 1)
	limit := queryInt(r, "limit", 12)

	posts, total, err := h.repo.ListPosts(r.Context(), repository.PostFilter{
		Status:       "published",
		CategorySlug: cat,
		Query:        q,
		Page:         page,
		Limit:        limit,
	})
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Search failed")
		return
	}
	writeJSONWithMeta(w, http.StatusOK, nonNil(posts), makeMeta(page, limit, total))
}

func (h *PublicHandler) ListTopAuthors(w http.ResponseWriter, r *http.Request) {
	sortBy := r.URL.Query().Get("sort")
	if sortBy == "" {
		sortBy = "favorites"
	}
	cacheKey := "public:top-authors:" + sortBy
	if cached, ok := h.cache.Get(cacheKey); ok {
		writeJSON(w, http.StatusOK, cached)
		return
	}
	authors, err := h.repo.GetTopAuthors(r.Context(), sortBy)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load top authors")
		return
	}
	h.cache.Set(cacheKey, authors, 45*time.Second)
	writeJSON(w, http.StatusOK, authors)
}

func (h *PublicHandler) GetAuthorBySlug(w http.ResponseWriter, r *http.Request) {
	slug := chi.URLParam(r, "slug")
	author, err := h.repo.GetUserBySlug(r.Context(), slug)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Author not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load author")
		return
	}
	posts, total, err := h.repo.ListPosts(r.Context(), repository.PostFilter{
		Status:     "published",
		AuthorSlug: slug,
		Limit:      50,
	})
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load author articles")
		return
	}

	var stats *domain.TopAuthorStats
	if allTop, err := h.repo.GetTopAuthors(r.Context(), "favorites"); err == nil {
		for i := range allTop {
			if allTop[i].Author.ID == author.ID {
				cp := allTop[i]
				stats = &cp
				break
			}
		}
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"author":   author,
		"stats":    stats,
		"articles": nonNil(posts),
		"total":    total,
	})
}

func (h *PublicHandler) GetTagBySlug(w http.ResponseWriter, r *http.Request) {
	slug := chi.URLParam(r, "slug")
	tag, err := h.repo.GetTagBySlug(r.Context(), slug)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Topic not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load topic")
		return
	}
	posts, total, err := h.repo.ListPosts(r.Context(), repository.PostFilter{
		Status:  "published",
		TagSlug: slug,
		Limit:   50,
	})
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load topic articles")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"tag":      tag,
		"articles": nonNil(posts),
		"total":    total,
	})
}

func (h *PublicHandler) GetStaticPage(w http.ResponseWriter, r *http.Request) {
	slug := chi.URLParam(r, "slug")
	page, err := h.repo.GetStaticPage(r.Context(), slug)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "NOT_FOUND", "Page not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load page")
		return
	}
	writeJSON(w, http.StatusOK, page)
}

func (h *PublicHandler) ListActiveAdSlots(w http.ResponseWriter, r *http.Request) {
	page := r.URL.Query().Get("page")
	slots, err := h.repo.ListAdSlots(r.Context(), page, true)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load ad slots")
		return
	}
	writeJSON(w, http.StatusOK, slots)
}

func (h *PublicHandler) SubscribeNewsletter(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Email  string `json:"email"`
		Source string `json:"source"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	email := strings.TrimSpace(body.Email)
	if email == "" || !strings.Contains(email, "@") {
		writeError(w, http.StatusBadRequest, "INVALID_EMAIL", "Valid email address is required")
		return
	}
	if err := h.repo.SubscribeNewsletter(r.Context(), email, body.Source); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to subscribe")
		return
	}
	writeJSON(w, http.StatusCreated, map[string]any{
		"subscribed": true,
		"email":      strings.ToLower(email),
	})
}

func (h *PublicHandler) SubmitContact(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Name    string `json:"name"`
		Email   string `json:"email"`
		Subject string `json:"subject"`
		Message string `json:"message"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	if strings.TrimSpace(body.Name) == "" || !strings.Contains(body.Email, "@") || strings.TrimSpace(body.Message) == "" {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Name, valid email, and message are required")
		return
	}
	msg := &domain.ContactMessage{
		Name:    strings.TrimSpace(body.Name),
		Email:   strings.TrimSpace(body.Email),
		Subject: strings.TrimSpace(body.Subject),
		Message: strings.TrimSpace(body.Message),
	}
	if err := h.repo.CreateContactMessage(r.Context(), msg); err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to save contact message")
		return
	}
	writeJSON(w, http.StatusCreated, msg)
}

func nonNil[T any](in []T) []T {
	if in == nil {
		return []T{}
	}
	return in
}
