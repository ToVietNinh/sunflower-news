package handler

import (
	"net/http"
	"net/url"
	"strconv"
	"time"

	"sunflower-news/backend/internal/repository"
)

func (h *PublicHandler) GetSitemapURLs(w http.ResponseWriter, r *http.Request) {
	page := 1
	var parseErr error
	if raw := r.URL.Query().Get("page"); raw != "" {
		page, parseErr = strconv.Atoi(raw)
	}
	if parseErr != nil || page < 1 || page > 100000 {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Invalid sitemap page")
		return
	}
	rows, total, err := h.repo.ListSitemapURLs(r.Context(), page)
	if err != nil {
		writeError(w, http.StatusServiceUnavailable, "SITEMAP_UNAVAILABLE", "Could not load sitemap")
		return
	}
	prefixes := map[string]string{"post": "/", "category": "/category/", "page": "/p/", "author": "/author/", "tag": "/tag/"}
	paths := make([]string, 0, len(rows))
	lastMod := make(map[string]string)
	now := time.Now()
	for _, row := range rows {
		path := prefixes[row.Kind] + url.PathEscape(row.Slug)
		paths = append(paths, path)
		if row.LastMod != nil && !row.LastMod.IsZero() && !row.LastMod.After(now) {
			lastMod[path] = row.LastMod.UTC().Format(time.RFC3339)
		}
	}
	writeJSONWithMeta(w, http.StatusOK, paths, PageMeta{
		Page: page, Limit: repository.SitemapPageSize, Total: total,
		TotalPages: (total + repository.SitemapPageSize - 1) / repository.SitemapPageSize,
		LastMod:    lastMod,
	})
}
