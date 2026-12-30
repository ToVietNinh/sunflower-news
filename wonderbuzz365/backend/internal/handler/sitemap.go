package handler

import (
	"net/http"
	"net/url"
	"strconv"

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
	for _, row := range rows {
		paths = append(paths, prefixes[row.Kind]+url.PathEscape(row.Slug))
	}
	writeJSONWithMeta(w, http.StatusOK, paths, PageMeta{
		Page: page, Limit: repository.SitemapPageSize, Total: total,
		TotalPages: (total + repository.SitemapPageSize - 1) / repository.SitemapPageSize,
	})
}
