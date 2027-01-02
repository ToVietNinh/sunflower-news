package repository

import (
	"context"
	"time"
)

const SitemapPageSize = 5000

type SitemapURL struct {
	Kind    string
	Slug    string
	LastMod *time.Time `db:"lastmod"`
}

// Only publicly reachable editorial resources are included. View and bookmark
// increments also update posts.updated_at, so that timestamp is not a lastmod.
const sitemapResources = `
 SELECT 'post' AS kind, slug,
  CASE WHEN modified_at > published_at THEN modified_at ELSE published_at END AS lastmod
 FROM posts WHERE status = 'published'
 UNION ALL SELECT 'category', slug, NULL FROM categories
 UNION ALL SELECT 'page', slug, NULL FROM static_pages
 UNION ALL SELECT 'author', u.slug, NULL FROM users u WHERE EXISTS (
  SELECT 1 FROM posts p WHERE p.author_id = u.id AND p.status = 'published')
 UNION ALL SELECT 'tag', t.slug, NULL FROM tags t WHERE EXISTS (
  SELECT 1 FROM post_tags pt JOIN posts p ON p.id = pt.post_id
  WHERE pt.tag_id = t.id AND p.status = 'published')
`

func (r *NewsRepository) ListSitemapURLs(ctx context.Context, page int) ([]SitemapURL, int, error) {
	var total int
	if err := r.db.GetContext(ctx, &total, "SELECT COUNT(*) FROM ("+sitemapResources+") resources"); err != nil {
		return nil, 0, err
	}
	var rows []SitemapURL
	err := r.db.SelectContext(ctx, &rows, "SELECT kind, slug, lastmod FROM ("+sitemapResources+") resources ORDER BY kind, slug LIMIT ? OFFSET ?", SitemapPageSize, (page-1)*SitemapPageSize)
	return rows, total, err
}
