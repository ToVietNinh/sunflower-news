package handler

import (
	"context"
	"errors"
	"fmt"
	"html"
	"log/slog"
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

// GetNavigation supplies the small subset needed by persistent site chrome.
func (h *PublicHandler) GetNavigation(w http.ResponseWriter, r *http.Request) {
	const key = "public:navigation"
	if cached, ok := h.cache.Get(key); ok {
		writeJSON(w, http.StatusOK, cached)
		return
	}
	payload := make(map[string]any)
	for _, section := range []struct {
		name, sort string
		limit      int
	}{
		{"articles", "latest", 50}, {"trending", "trending", 3},
	} {
		posts, err := h.repo.FeedPosts(r.Context(), repository.PostFilter{
			Status: "published", Sort: section.sort, Limit: section.limit, Summary: true,
		})
		if err != nil {
			writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Could not load navigation")
			return
		}
		summaries := make([]map[string]any, 0, len(posts))
		for _, post := range posts {
			summaries = append(summaries, map[string]any{
				"id": post.ID, "title": post.Title, "slug": post.Slug, "excerpt": post.Excerpt,
				"featured_image": post.FeaturedImage, "published_at": post.PublishedAt,
				"author":   map[string]any{"name": post.Author.Name},
				"category": map[string]any{"name": post.Category.Name, "slug": post.Category.Slug},
			})
		}
		payload[section.name] = summaries
	}
	h.cache.Set(key, payload, 45*time.Second)
	writeJSON(w, http.StatusOK, payload)
}

func (h *PublicHandler) GetHome(w http.ResponseWriter, r *http.Request) {
	const cacheKey = "public:home"
	if cached, ok := h.cache.Get(cacheKey); ok {
		writeJSON(w, http.StatusOK, cached)
		return
	}

	ctx := r.Context()
	payload, err := h.homeFeed(ctx)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load homepage feed")
		return
	}

	h.cache.Set(cacheKey, payload, 45*time.Second)
	writeJSON(w, http.StatusOK, payload)
}

func (h *PublicHandler) homeFeed(ctx context.Context) (*domain.HomePageData, error) {
	categories, err := h.repo.ListCategories(ctx)
	if err != nil {
		return nil, err
	}
	var payload domain.HomePageData
	payload.Categories = nonNil(categories)
	payload.Sections = []domain.HomeCategorySection{}
	for _, category := range categories {
		if !category.ShowOnHome {
			continue
		}
		articles, err := h.repo.FeedPosts(ctx, repository.PostFilter{
			Status: "published", Format: "article", CategoryID: category.ID, Limit: 6,
		})
		if err != nil {
			return nil, err
		}
		if len(articles) > 0 {
			payload.Sections = append(payload.Sections, domain.HomeCategorySection{
				Category: category, Articles: articles,
			})
		}
	}
	for _, section := range []struct {
		filter repository.PostFilter
		target *[]domain.Article
	}{
		{repository.PostFilter{Limit: 7}, &payload.Latest},
		{repository.PostFilter{Recommended: boolPtr(true), Limit: 7}, &payload.Recommended},
		{repository.PostFilter{Sort: "trending", Limit: 5}, &payload.Trending},
	} {
		section.filter.Status = "published"
		posts, err := h.repo.FeedPosts(ctx, section.filter)
		if err != nil {
			return nil, err
		}
		*section.target = nonNil(posts)
	}
	featured, err := h.repo.FeedPosts(ctx, repository.PostFilter{
		Status: "published", Featured: boolPtr(true), Limit: 1,
	})
	if err != nil {
		return nil, err
	}
	if len(featured) != 0 {
		payload.HeroFeatured = &featured[0]
	} else if len(payload.Latest) != 0 {
		payload.HeroFeatured = &payload.Latest[0]
	}
	if payload.HeroFeatured != nil {
		payload.Latest = homeStories(payload.Latest, payload.HeroFeatured.ID)
		payload.Recommended = homeStories(payload.Recommended, payload.HeroFeatured.ID)
	}
	payload.TopAuthors, err = h.topAuthors(ctx, "favorites")
	if err != nil {
		return nil, err
	}
	return &payload, nil
}

func boolPtr(value bool) *bool { return &value }

func homeStories(posts []domain.Article, heroID uint64) []domain.Article {
	result := make([]domain.Article, 0, 6)
	for _, post := range posts {
		if post.ID != heroID && len(result) < 6 {
			result = append(result, post)
		}
	}
	return result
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

func (h *PublicHandler) LookupPosts(w http.ResponseWriter, r *http.Request) {
	var body struct {
		PostIDs []uint64 `json:"post_ids"`
	}
	if err := decodeJSON(r, &body); err != nil || len(body.PostIDs) > 100 {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Provide up to 100 post IDs")
		return
	}
	posts, err := h.repo.PublishedPostsByIDs(r.Context(), body.PostIDs)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load articles")
		return
	}
	writeJSON(w, http.StatusOK, nonNil(posts))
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

	// Hide a pasted copy of the headline only in the public response. The
	// sanitizer has already converted body h1 elements to h2.
	headline := "<h2>" + html.EscapeString(strings.TrimSpace(article.Title)) + "</h2>"
	if body, repeated := strings.CutPrefix(strings.TrimSpace(article.ContentHTML), headline); repeated {
		article.ContentHTML = strings.TrimSpace(body)
	}

	related, err := h.relatedPosts(r.Context(), article)
	if err != nil {
		// The article itself is still worth showing.
		slog.Error("could not load related stories", "post_id", article.ID, "error", err)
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
		"related":  nonNil(related),
		"trending": trending,
	})
}

const relatedPostCount = 4

// relatedPosts caches only the choice of stories, so titles and view counts stay current.
func (h *PublicHandler) relatedPosts(ctx context.Context, article *domain.Article) ([]domain.Article, error) {
	key := fmt.Sprintf("public:related:%d", article.ID)
	if cached, ok := h.cache.Get(key); ok {
		return h.repo.PublishedPostsByIDs(ctx, cached.([]uint64))
	}
	ids, err := h.repo.RelatedPostIDs(ctx, article, relatedPostCount)
	if err != nil {
		return nil, err
	}
	h.cache.Set(key, ids, 10*time.Minute)
	return h.repo.PublishedPostsByIDs(ctx, ids)
}

func (h *PublicHandler) RecordPostView(w http.ResponseWriter, r *http.Request) {
	slug := chi.URLParam(r, "slug")
	id, err := h.repo.PublishedPostID(r.Context(), slug)
	if errors.Is(err, repository.ErrNotFound) {
		writeError(w, http.StatusNotFound, "NOT_FOUND", "Article not found")
		return
	}
	if err != nil {
		writeError(w, http.StatusServiceUnavailable, "VIEWS_UNAVAILABLE", "Could not record the article view")
		return
	}
	h.views.Inc(id)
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
		Summary:      r.URL.Query().Get("summary") == "true",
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
	switch sortBy {
	case "views", "articles":
	default:
		sortBy = "favorites"
	}
	authors, err := h.topAuthors(r.Context(), sortBy)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load top authors")
		return
	}
	writeJSON(w, http.StatusOK, authors)
}

func (h *PublicHandler) topAuthors(ctx context.Context, sortBy string) ([]domain.TopAuthorStats, error) {
	cacheKey := "public:top-authors:" + sortBy
	if cached, ok := h.cache.Get(cacheKey); ok {
		return cached.([]domain.TopAuthorStats), nil
	}
	authors, err := h.repo.GetTopAuthors(ctx, sortBy)
	if err == nil {
		h.cache.Set(cacheKey, authors, 45*time.Second)
	}
	return authors, err
}

func (h *PublicHandler) GetAuthorBySlug(w http.ResponseWriter, r *http.Request) {
	slug := chi.URLParam(r, "slug")
	page := queryInt(r, "page", 1)
	limit := queryInt(r, "limit", 50)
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
		Page:       page,
		Limit:      limit,
		Summary:    r.URL.Query().Get("summary") == "true",
	})
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load author articles")
		return
	}

	var stats *domain.TopAuthorStats
	if allTop, err := h.topAuthors(r.Context(), "views"); err == nil {
		for i := range allTop {
			if allTop[i].Author.ID == author.ID {
				cp := allTop[i]
				stats = &cp
				break
			}
		}
	}

	writeJSONWithMeta(w, http.StatusOK, map[string]any{
		"author":   author,
		"stats":    stats,
		"articles": nonNil(posts),
		"total":    total,
	}, makeMeta(page, limit, total))
}

func (h *PublicHandler) GetTagBySlug(w http.ResponseWriter, r *http.Request) {
	slug := chi.URLParam(r, "slug")
	page := queryInt(r, "page", 1)
	limit := queryInt(r, "limit", 50)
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
		Page:    page,
		Limit:   limit,
		Summary: r.URL.Query().Get("summary") == "true",
	})
	if err != nil {
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load topic articles")
		return
	}
	writeJSONWithMeta(w, http.StatusOK, map[string]any{
		"tag":      tag,
		"articles": nonNil(posts),
		"total":    total,
	}, makeMeta(page, limit, total))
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
