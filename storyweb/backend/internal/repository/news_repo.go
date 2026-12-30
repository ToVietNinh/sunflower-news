package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"slices"
	"sort"
	"strings"

	"github.com/go-sql-driver/mysql"
	"github.com/jmoiron/sqlx"
	"storyweb/backend/internal/domain"
	"storyweb/backend/internal/util"
)

var (
	ErrNotFound     = errors.New("record not found")
	ErrConflict     = errors.New("conflict")
	ErrEmailExists  = errors.New("email already exists")
	ErrHasRelations = errors.New("resource still referenced by existing records")
	ErrForbidden    = errors.New("operation not permitted")
)

func isMySQLDuplicateErr(err error) (*mysql.MySQLError, bool) {
	var me *mysql.MySQLError
	if errors.As(err, &me) && me.Number == 1062 {
		return me, true
	}
	return nil, false
}

type PostFilter struct {
	Summary      bool   // Omit body HTML for navigation summaries.
	Status       string // "published", "draft", "scheduled", or "" for all
	CategorySlug string
	CategoryID   uint64
	Language     string // of the category
	AuthorSlug   string
	AuthorID     uint64
	TagSlug      string
	Format       string
	Featured     *bool
	Recommended  *bool
	Sort         string // "latest", "trending", "favorites"
	Query        string
	Page         int
	Limit        int
}

type NewsRepository struct {
	db *sqlx.DB
}

func NewNewsRepository(db *sqlx.DB) *NewsRepository {
	return &NewsRepository{db: db}
}

// ================= CATEGORIES =================

func (r *NewsRepository) ListCategories(ctx context.Context) ([]domain.Category, error) {
	const q = `
		SELECT c.id, c.name, c.slug, c.description, c.parent_id, c.sort_order,
		       c.show_in_nav, c.show_on_home, c.language, c.is_fiction,
		       COUNT(CASE WHEN p.status = 'published' THEN 1 END) AS post_count
		FROM categories c
		LEFT JOIN posts p ON p.category_id = c.id
		GROUP BY c.id
		ORDER BY c.sort_order ASC, c.id ASC
	`
	list := []domain.Category{}
	if err := r.db.SelectContext(ctx, &list, q); err != nil {
		return nil, err
	}
	return list, nil
}

func (r *NewsRepository) GetCategoryBySlug(ctx context.Context, slug string) (*domain.Category, error) {
	const q = `
		SELECT c.id, c.name, c.slug, c.description, c.parent_id, c.sort_order,
		       c.show_in_nav, c.show_on_home, c.language, c.is_fiction,
		       COUNT(CASE WHEN p.status = 'published' THEN 1 END) AS post_count
		FROM categories c
		LEFT JOIN posts p ON p.category_id = c.id
		WHERE c.slug = ?
		GROUP BY c.id
	`
	var cat domain.Category
	if err := r.db.GetContext(ctx, &cat, q, slug); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &cat, nil
}

func (r *NewsRepository) CreateCategory(ctx context.Context, cat *domain.Category) error {
	res, err := r.db.ExecContext(ctx, `
		INSERT INTO categories (name, slug, description, parent_id, sort_order, show_in_nav, show_on_home, language, is_fiction)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
	`, cat.Name, cat.Slug, cat.Description, cat.ParentID, cat.SortOrder, cat.ShowInNav, cat.ShowOnHome, cat.Language, cat.IsFiction)
	if err != nil {
		return err
	}
	id, _ := res.LastInsertId()
	cat.ID = uint64(id)
	return nil
}

// requireUpdatedRow returns ErrNotFound when an UPDATE matched no row. MySQL also
// reports zero affected rows when the saved values are unchanged, so check existence.
func (r *NewsRepository) requireUpdatedRow(ctx context.Context, res sql.Result, existsQuery string, id any) error {
	n, err := res.RowsAffected()
	if err != nil || n > 0 {
		return err
	}
	var exists bool
	if err := r.db.GetContext(ctx, &exists, existsQuery, id); err != nil {
		return err
	}
	if !exists {
		return ErrNotFound
	}
	return nil
}

func (r *NewsRepository) UpdateCategory(ctx context.Context, cat *domain.Category) error {
	res, err := r.db.ExecContext(ctx, `
		UPDATE categories
		SET name = ?, slug = ?, description = ?, sort_order = ?, show_in_nav = ?, show_on_home = ?, language = ?, is_fiction = ?
		WHERE id = ?
	`, cat.Name, cat.Slug, cat.Description, cat.SortOrder, cat.ShowInNav, cat.ShowOnHome, cat.Language, cat.IsFiction, cat.ID)
	if err != nil {
		return err
	}
	return r.requireUpdatedRow(ctx, res, `SELECT EXISTS(SELECT 1 FROM categories WHERE id = ?)`, cat.ID)
}

func (r *NewsRepository) DeleteCategory(ctx context.Context, id uint64) error {
	var count int
	if err := r.db.GetContext(ctx, &count, `SELECT COUNT(*) FROM posts WHERE category_id = ?`, id); err != nil {
		return err
	}
	if count > 0 {
		return ErrHasRelations
	}
	res, err := r.db.ExecContext(ctx, `DELETE FROM categories WHERE id = ?`, id)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrNotFound
	}
	return nil
}

// ================= POSTS =================

func (r *NewsRepository) ListPosts(ctx context.Context, f PostFilter) ([]domain.Article, int, error) {
	return r.listPosts(ctx, f, true)
}

func (r *NewsRepository) FeedPosts(ctx context.Context, f PostFilter) ([]domain.Article, error) {
	articles, _, err := r.listPosts(ctx, f, false)
	return articles, err
}

func (r *NewsRepository) listPosts(ctx context.Context, f PostFilter, count bool) ([]domain.Article, int, error) {
	if f.Page < 1 {
		f.Page = 1
	}
	if f.Limit <= 0 || f.Limit > 100 {
		f.Limit = 20
	}

	var joins []string
	var where []string
	var args []any

	if f.Status != "" {
		where = append(where, "p.status = ?")
		args = append(args, f.Status)
	}
	if f.CategorySlug != "" && f.CategorySlug != "all" {
		joins = append(joins, "JOIN categories c_f ON c_f.id = p.category_id")
		where = append(where, "c_f.slug = ?")
		args = append(args, f.CategorySlug)
	}
	if f.CategoryID != 0 {
		where = append(where, "p.category_id = ?")
		args = append(args, f.CategoryID)
	}
	if f.Language != "" {
		where = append(where, "p.category_id IN (SELECT id FROM categories WHERE language = ?)")
		args = append(args, f.Language)
	}
	if f.AuthorSlug != "" {
		joins = append(joins, "JOIN users u_f ON u_f.id = p.author_id")
		where = append(where, "u_f.slug = ?")
		args = append(args, f.AuthorSlug)
	}
	if f.AuthorID != 0 {
		where = append(where, "p.author_id = ?")
		args = append(args, f.AuthorID)
	}
	if f.TagSlug != "" {
		joins = append(joins, "JOIN post_tags pt_f ON pt_f.post_id = p.id JOIN tags t_f ON t_f.id = pt_f.tag_id")
		where = append(where, "t_f.slug = ?")
		args = append(args, f.TagSlug)
	}
	if f.Format != "" {
		where = append(where, "p.format = ?")
		args = append(args, f.Format)
	}
	if f.Featured != nil {
		where = append(where, "p.is_featured = ?")
		args = append(args, *f.Featured)
	}
	if f.Recommended != nil {
		where = append(where, "p.is_recommended = ?")
		args = append(args, *f.Recommended)
	}
	if q := strings.TrimSpace(f.Query); q != "" {
		like := "%" + q + "%"
		if terms := util.FullTextQuery(q); terms != "" && len(q) >= 3 {
			where = append(where, "(MATCH(p.title, p.excerpt, p.content_plain) AGAINST (? IN BOOLEAN MODE) OR p.title LIKE ? OR p.excerpt LIKE ?)")
			args = append(args, terms, like, like)
		} else {
			where = append(where, "(p.title LIKE ? OR p.excerpt LIKE ?)")
			args = append(args, like, like)
		}
	}

	joinSQL := strings.Join(joins, " ")
	whereSQL := ""
	if len(where) > 0 {
		whereSQL = "WHERE " + strings.Join(where, " AND ")
	}

	var total int
	if count {
		countQuery := fmt.Sprintf("SELECT COUNT(DISTINCT p.id) FROM posts p %s %s", joinSQL, whereSQL)
		if err := r.db.GetContext(ctx, &total, countQuery, args...); err != nil {
			return nil, 0, err
		}
	}

	orderBy := "p.published_at DESC, p.id DESC"
	switch f.Sort {
	case "trending", "views":
		orderBy = "p.view_count DESC, p.published_at DESC, p.id DESC"
	case "favorites":
		orderBy = "p.favorite_count DESC, p.published_at DESC, p.id DESC"
	}

	offset := (f.Page - 1) * f.Limit
	contentColumn := "p.content_html"
	if f.Summary {
		contentColumn = "'' AS content_html"
	}
	listQuery := fmt.Sprintf(`
		SELECT DISTINCT p.id, p.seo_title, p.modified_at, p.title, p.slug, p.excerpt, %s, p.featured_image,
		       p.image_caption, p.format, p.video_duration, p.video_url, p.status,
		       p.is_featured, p.is_recommended, p.view_count, p.favorite_count,
		       p.reading_time_min, p.author_id, p.category_id, p.previous_part_id, p.published_at
		FROM posts p
		%s
		%s
		ORDER BY %s
		LIMIT ? OFFSET ?
	`, contentColumn, joinSQL, whereSQL, orderBy)

	listArgs := append(append([]any{}, args...), f.Limit, offset)
	var articles []domain.Article
	if err := r.db.SelectContext(ctx, &articles, listQuery, listArgs...); err != nil {
		return nil, 0, err
	}

	if err := r.hydrateArticles(ctx, articles); err != nil {
		return nil, 0, err
	}
	return articles, total, nil
}

func (r *NewsRepository) GetPostBySlug(ctx context.Context, slug string) (*domain.Article, error) {
	const q = `
		SELECT id, seo_title, modified_at, title, slug, excerpt, content_html, featured_image, image_caption,
		       format, video_duration, video_url, status, is_featured, is_recommended,
		       view_count, favorite_count, reading_time_min, author_id, category_id, previous_part_id, published_at
		FROM posts WHERE slug = ? LIMIT 1
	`
	var art domain.Article
	if err := r.db.GetContext(ctx, &art, q, slug); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	slice := []domain.Article{art}
	if err := r.hydrateArticles(ctx, slice); err != nil {
		return nil, err
	}
	return &slice[0], nil
}

func (r *NewsRepository) PublishedPostID(ctx context.Context, slug string) (uint64, error) {
	var id uint64
	err := r.db.GetContext(ctx, &id, `SELECT id FROM posts WHERE slug = ? AND status = 'published'`, slug)
	if errors.Is(err, sql.ErrNoRows) {
		return 0, ErrNotFound
	}
	return id, err
}

func (r *NewsRepository) GetPostByID(ctx context.Context, id uint64) (*domain.Article, error) {
	const q = `
		SELECT id, seo_title, modified_at, title, slug, excerpt, content_html, featured_image, image_caption,
		       format, video_duration, video_url, status, is_featured, is_recommended,
		       view_count, favorite_count, reading_time_min, author_id, category_id, previous_part_id, published_at
		FROM posts WHERE id = ? LIMIT 1
	`
	var art domain.Article
	if err := r.db.GetContext(ctx, &art, q, id); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	slice := []domain.Article{art}
	if err := r.hydrateArticles(ctx, slice); err != nil {
		return nil, err
	}
	return &slice[0], nil
}

func (r *NewsRepository) hydrateArticles(ctx context.Context, articles []domain.Article) error {
	if len(articles) == 0 {
		return nil
	}

	authorIDs := make([]uint64, 0, len(articles))
	catIDs := make([]uint64, 0, len(articles))
	postIDs := make([]uint64, 0, len(articles))
	seenA, seenC := map[uint64]bool{}, map[uint64]bool{}

	for _, a := range articles {
		postIDs = append(postIDs, a.ID)
		if !seenA[a.AuthorID] {
			seenA[a.AuthorID] = true
			authorIDs = append(authorIDs, a.AuthorID)
		}
		if !seenC[a.CategoryID] {
			seenC[a.CategoryID] = true
			catIDs = append(catIDs, a.CategoryID)
		}
	}

	// Fetch authors
	aQuery, aArgs, err := sqlx.In(`
		SELECT id, name, slug, newsroom_role, avatar_url, bio, twitter_url, linkedin_url, system_role
		FROM users WHERE id IN (?)
	`, authorIDs)
	if err != nil {
		return err
	}
	var authors []domain.Author
	if err := r.db.SelectContext(ctx, &authors, r.db.Rebind(aQuery), aArgs...); err != nil {
		return err
	}
	authorMap := make(map[uint64]domain.Author, len(authors))
	for _, u := range authors {
		authorMap[u.ID] = u
	}

	// Fetch categories
	cQuery, cArgs, err := sqlx.In(`
		SELECT id, name, slug, description, sort_order, show_in_nav, show_on_home, language, is_fiction
		FROM categories WHERE id IN (?)
	`, catIDs)
	if err != nil {
		return err
	}
	var cats []domain.Category
	if err := r.db.SelectContext(ctx, &cats, r.db.Rebind(cQuery), cArgs...); err != nil {
		return err
	}
	catMap := make(map[uint64]domain.Category, len(cats))
	for _, c := range cats {
		catMap[c.ID] = c
	}

	// Fetch tags
	tQuery, tArgs, err := sqlx.In(`
		SELECT pt.post_id, t.id, t.name, t.slug
		FROM post_tags pt
		JOIN tags t ON t.id = pt.tag_id
		WHERE pt.post_id IN (?)
	`, postIDs)
	if err != nil {
		return err
	}
	type postTagRow struct {
		PostID uint64 `db:"post_id"`
		ID     uint64 `db:"id"`
		Name   string `db:"name"`
		Slug   string `db:"slug"`
	}
	var tagRows []postTagRow
	if err := r.db.SelectContext(ctx, &tagRows, r.db.Rebind(tQuery), tArgs...); err != nil {
		return err
	}
	tagMap := make(map[uint64][]domain.Tag)
	for _, tr := range tagRows {
		tagMap[tr.PostID] = append(tagMap[tr.PostID], domain.Tag{ID: tr.ID, Name: tr.Name, Slug: tr.Slug})
	}

	for i := range articles {
		articles[i].ContentHTML = util.SanitizeEditorialHTML(articles[i].ContentHTML)
		articles[i].Author = authorMap[articles[i].AuthorID]
		articles[i].Category = catMap[articles[i].CategoryID]
		if tags, ok := tagMap[articles[i].ID]; ok {
			articles[i].Tags = tags
		} else {
			articles[i].Tags = []domain.Tag{}
		}
	}
	return nil
}

func (r *NewsRepository) CreatePost(ctx context.Context, post *domain.Article, tagNames []string) error {
	post.ContentHTML = util.SanitizeEditorialHTML(post.ContentHTML)
	post.ContentPlain = util.StripHTML(post.ContentHTML)
	if post.ReadingTimeMin <= 0 {
		post.ReadingTimeMin = util.EstimateReadingTime(post.ContentHTML)
	}
	if post.Slug == "" {
		post.Slug = util.Slugify(post.Title)
	}
	if post.Format == "" {
		post.Format = "article"
	}
	if post.Status == "" {
		post.Status = "draft"
	}

	tx, err := r.db.BeginTxx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	if err := checkPreviousPart(ctx, tx, post); err != nil {
		return err
	}
	if post.Slug, err = freePostSlug(ctx, tx, post.Slug); err != nil {
		return err
	}

	res, err := tx.ExecContext(ctx, `
		INSERT INTO posts (
			seo_title, title, slug, excerpt, content_html, content_plain, featured_image, image_caption,
			format, video_duration, video_url, status, is_featured, is_recommended,
			view_count, favorite_count, reading_time_min, author_id, category_id, previous_part_id, published_at
		) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`,
		post.SEOTitle, post.Title, post.Slug, post.Excerpt, post.ContentHTML, post.ContentPlain,
		post.FeaturedImage, post.ImageCaption, post.Format, post.VideoDuration, post.VideoURL,
		post.Status, post.IsFeatured, post.IsRecommended, post.ViewCount, post.FavoriteCount,
		post.ReadingTimeMin, post.AuthorID, post.CategoryID, post.PreviousPartID, post.PublishedAt,
	)
	if err != nil {
		return err
	}
	id, _ := res.LastInsertId()
	post.ID = uint64(id)

	if err := syncPostTagsTx(ctx, tx, post.ID, tagNames); err != nil {
		return err
	}
	return tx.Commit()
}

// UpdatePost saves an article. A non-zero ownerID limits the change to that author's own
// article, which must stay published with its original date once it is live.
func (r *NewsRepository) UpdatePost(ctx context.Context, actorID uint64, post *domain.Article, tagNames []string, ownerID uint64) error {
	post.ContentHTML = util.SanitizeEditorialHTML(post.ContentHTML)
	post.ContentPlain = util.StripHTML(post.ContentHTML)
	post.ReadingTimeMin = util.EstimateReadingTime(post.ContentHTML)

	tx, err := r.db.BeginTxx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	before, err := lockPost(ctx, tx, post.ID)
	if err != nil {
		return err
	}
	if ownerID != 0 && before.AuthorID != ownerID {
		return ErrForbidden
	}
	if ownerID != 0 && before.Status == "published" {
		if post.Status != "published" {
			return ErrForbidden
		}
		post.PublishedAt = before.PublishedAt
	}

	if err := checkPreviousPart(ctx, tx, post); err != nil {
		return err
	}
	_, err = tx.ExecContext(ctx, `
		UPDATE posts SET
			modified_at = UTC_TIMESTAMP(), seo_title = ?, title = ?, slug = ?, excerpt = ?, content_html = ?, content_plain = ?,
			featured_image = ?, image_caption = ?, format = ?, video_duration = ?, video_url = ?,
			status = ?, is_featured = ?, is_recommended = ?, reading_time_min = ?,
			author_id = ?, category_id = ?, previous_part_id = ?, published_at = ?
		WHERE id = ?
	`,
		post.SEOTitle, post.Title, post.Slug, post.Excerpt, post.ContentHTML, post.ContentPlain,
		post.FeaturedImage, post.ImageCaption, post.Format, post.VideoDuration, post.VideoURL,
		post.Status, post.IsFeatured, post.IsRecommended, post.ReadingTimeMin,
		post.AuthorID, post.CategoryID, post.PreviousPartID, post.PublishedAt, post.ID,
	)
	if err != nil {
		return err
	}
	if err := auditPostUpdate(ctx, tx, actorID, before, post); err != nil {
		return err
	}

	if tagNames != nil {
		if err := syncPostTagsTx(ctx, tx, post.ID, tagNames); err != nil {
			return err
		}
	}
	return tx.Commit()
}

// DeletePost removes an article. A non-zero ownerID limits it to that author's own articles.
func (r *NewsRepository) DeletePost(ctx context.Context, actorID, id, ownerID uint64) error {
	tx, err := r.db.BeginTxx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	post, err := lockPost(ctx, tx, id)
	if ownerID != 0 && (errors.Is(err, ErrNotFound) || (err == nil && post.AuthorID != ownerID)) {
		return ErrForbidden
	}
	if err != nil {
		return err
	}
	if post.Status == "published" {
		author, err := userName(ctx, tx, post.AuthorID)
		if err != nil {
			return err
		}
		if err := writeAudit(ctx, tx, actorID, auditArticleDeleted, id, post.Title, author, ""); err != nil {
			return err
		}
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM posts WHERE id = ?`, id); err != nil {
		return err
	}
	return tx.Commit()
}

func syncPostTagsTx(ctx context.Context, tx *sqlx.Tx, postID uint64, tagNames []string) error {
	if _, err := tx.ExecContext(ctx, `DELETE FROM post_tags WHERE post_id = ?`, postID); err != nil {
		return err
	}
	seen := make(map[string]bool)
	for _, raw := range tagNames {
		name := strings.TrimSpace(raw)
		if name == "" {
			continue
		}
		slug := util.Slugify(name)
		if seen[slug] {
			continue
		}
		seen[slug] = true

		_, err := tx.ExecContext(ctx, `INSERT IGNORE INTO tags (name, slug) VALUES (?, ?)`, name, slug)
		if err != nil {
			return err
		}
		var tagID uint64
		if err := tx.GetContext(ctx, &tagID, `SELECT id FROM tags WHERE slug = ?`, slug); err != nil {
			return err
		}
		if _, err := tx.ExecContext(ctx, `INSERT IGNORE INTO post_tags (post_id, tag_id) VALUES (?, ?)`, postID, tagID); err != nil {
			return err
		}
	}
	return nil
}

func (r *NewsRepository) FlushViews(ctx context.Context, counts map[uint64]uint64) error {
	tx, err := r.db.BeginTxx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	ids := make([]uint64, 0, len(counts))
	for id := range counts {
		ids = append(ids, id)
	}
	slices.Sort(ids)
	for _, id := range ids {
		if _, err := tx.ExecContext(ctx, `UPDATE posts SET view_count = view_count + ? WHERE id = ?`, counts[id], id); err != nil {
			return err
		}
	}
	return tx.Commit()
}

func (r *NewsRepository) PublishScheduledPosts(ctx context.Context) (int64, error) {
	res, err := r.db.ExecContext(ctx, `
		UPDATE posts SET status = 'published'
		WHERE status = 'scheduled' AND published_at <= NOW()
	`)
	if err != nil {
		return 0, err
	}
	return res.RowsAffected()
}

// ================= TOP AUTHORS =================

func (r *NewsRepository) GetTopAuthors(ctx context.Context, sortBy string) ([]domain.TopAuthorStats, error) {
	var rows []struct {
		ID        uint64 `db:"id"`
		AuthorID  uint64 `db:"author_id"`
		Favorites uint64 `db:"favorite_count"`
		Views     uint64 `db:"view_count"`
		Beat      string `db:"beat"`
	}
	if err := r.db.SelectContext(ctx, &rows, `
		SELECT p.id, p.author_id, p.favorite_count, p.view_count, c.name AS beat
		FROM posts p JOIN categories c ON c.id = p.category_id
		WHERE p.status = 'published'
		ORDER BY p.favorite_count DESC, p.view_count DESC, p.published_at DESC, p.id DESC
	`); err != nil {
		return nil, err
	}

	type authorStats struct {
		stats domain.TopAuthorStats
		beats map[string]bool
	}
	byAuthor := make(map[uint64]*authorStats)
	var featuredIDs []uint64
	for _, row := range rows {
		entry := byAuthor[row.AuthorID]
		if entry == nil {
			entry = &authorStats{beats: make(map[string]bool)}
			byAuthor[row.AuthorID] = entry
		}
		entry.stats.TotalFavorites += row.Favorites
		entry.stats.TotalViews += row.Views
		entry.stats.ArticleCount++
		entry.stats.ArticleIDs = append(entry.stats.ArticleIDs, row.ID)
		entry.beats[row.Beat] = true
		if entry.stats.ArticleCount <= 2 {
			featuredIDs = append(featuredIDs, row.ID)
		}
	}

	featured, err := r.articlesByIDs(ctx, featuredIDs)
	if err != nil {
		return nil, err
	}
	for i := range featured {
		post := &featured[i]
		entry := byAuthor[post.AuthorID]
		if entry.stats.TopArticle == nil {
			entry.stats.TopArticle = post
			entry.stats.Author = post.Author
		}
		entry.stats.TopArticles = append(entry.stats.TopArticles, *post)
	}

	result := make([]domain.TopAuthorStats, 0, len(byAuthor))
	for _, entry := range byAuthor {
		if entry.stats.TopArticle == nil {
			continue
		}
		for beat := range entry.beats {
			entry.stats.Beats = append(entry.stats.Beats, beat)
		}
		sort.Strings(entry.stats.Beats)
		result = append(result, entry.stats)
	}

	score := func(entry domain.TopAuthorStats) uint64 {
		switch sortBy {
		case "views":
			return entry.TotalViews
		case "articles":
			return uint64(entry.ArticleCount)
		default:
			return entry.TotalFavorites
		}
	}
	sort.Slice(result, func(i, j int) bool {
		left, right := score(result[i]), score(result[j])
		if left == right {
			return result[i].Author.ID < result[j].Author.ID
		}
		return left > right
	})
	for i := range result {
		result[i].Rank = i + 1
	}
	return result, nil
}

// ================= USERS =================

func (r *NewsRepository) ListUsers(ctx context.Context) ([]domain.Author, error) {
	var users []domain.Author
	err := r.db.SelectContext(ctx, &users, `
		SELECT u.id, u.email, u.name, u.slug, u.newsroom_role, u.avatar_url, u.bio, u.twitter_url, u.linkedin_url,
		       u.system_role, u.status, u.created_at, (SELECT COUNT(*) FROM posts WHERE author_id = u.id) AS post_count
		FROM users u
		ORDER BY u.id ASC
	`)
	return users, err
}

func (r *NewsRepository) ListPostAuthors(ctx context.Context) ([]domain.Author, error) {
	var list []domain.Author
	err := r.db.SelectContext(ctx, &list, `
		SELECT id, name, slug, newsroom_role, avatar_url, bio, system_role
		FROM users WHERE status = 'active' AND system_role IN ('admin', 'editor', 'author')
		ORDER BY name, id
	`)
	return list, err
}

func (r *NewsRepository) GetUserByEmail(ctx context.Context, email string) (*domain.Author, error) {
	var u domain.Author
	err := r.db.GetContext(ctx, &u, `
		SELECT id, email, password_hash, name, slug, newsroom_role, avatar_url, bio,
		       twitter_url, linkedin_url, system_role, status, created_at, session_version
		FROM users WHERE email = ? LIMIT 1
	`, strings.ToLower(strings.TrimSpace(email)))
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &u, nil
}

func (r *NewsRepository) GetUserByID(ctx context.Context, id uint64) (*domain.Author, error) {
	var u domain.Author
	err := r.db.GetContext(ctx, &u, `
		SELECT id, email, name, slug, newsroom_role, avatar_url, bio,
		       twitter_url, linkedin_url, system_role, status, created_at, session_version
		FROM users WHERE id = ? LIMIT 1
	`, id)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &u, nil
}

// ChangePassword also revokes existing sessions. The hash check prevents a stale
// request from overwriting a password that was changed concurrently.
func (r *NewsRepository) ChangePassword(ctx context.Context, userID uint64, currentHash, newHash string) error {
	result, err := r.db.ExecContext(ctx, `
		UPDATE users SET password_hash = ?, session_version = session_version + 1
		WHERE id = ? AND password_hash = BINARY ? AND status = 'active'
	`, newHash, userID, currentHash)
	if err != nil {
		return err
	}
	rows, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if rows == 0 {
		return ErrConflict
	}
	return nil
}

func (r *NewsRepository) GetUserBySlug(ctx context.Context, slug string) (*domain.Author, error) {
	var u domain.Author
	err := r.db.GetContext(ctx, &u, `
		SELECT id, name, slug, newsroom_role, avatar_url, bio, twitter_url, linkedin_url, system_role
		FROM users WHERE slug = ? AND (
			system_role IN ('admin', 'editor', 'author') OR EXISTS (
				SELECT 1 FROM posts WHERE posts.author_id = users.id AND posts.status = 'published'
			)
		) LIMIT 1
	`, slug)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &u, nil
}

func (r *NewsRepository) CreateUser(ctx context.Context, u *domain.Author) error {
	return createUser(ctx, r.db, u)
}

func createUser(ctx context.Context, db sqlx.ExecerContext, u *domain.Author) error {
	u.Email = strings.ToLower(strings.TrimSpace(u.Email))
	if u.Slug == "" {
		u.Slug = util.Slugify(u.Name)
	}
	if u.Slug == "" {
		u.Slug = "user"
	}
	if u.SystemRole == "" {
		u.SystemRole = "reader"
	}
	if u.Status == "" {
		u.Status = "active"
	}

	baseSlug := u.Slug
	for attempt := 0; attempt < 5; attempt++ {
		if attempt > 0 {
			u.Slug = fmt.Sprintf("%s-%d", baseSlug, attempt+1)
		}
		res, err := db.ExecContext(ctx, `
			INSERT INTO users (email, password_hash, name, slug, newsroom_role, avatar_url, bio, twitter_url, linkedin_url, system_role, status)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		`, u.Email, u.PasswordHash, u.Name, u.Slug, u.Role, u.AvatarURL, u.Bio, u.Twitter, u.LinkedIn, u.SystemRole, u.Status)
		if err != nil {
			if me, ok := isMySQLDuplicateErr(err); ok {
				if strings.Contains(me.Message, "uq_users_email") {
					return ErrEmailExists
				}
				if strings.Contains(me.Message, "uq_users_slug") {
					continue
				}
				return ErrConflict
			}
			return err
		}
		id, _ := res.LastInsertId()
		u.ID = uint64(id)
		return nil
	}
	return ErrConflict
}

func (r *NewsRepository) UpdateUser(ctx context.Context, actorID uint64, u *domain.Author) error {
	tx, err := r.db.BeginTxx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	before, err := lockMember(ctx, tx, u.ID)
	if err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `
		UPDATE users
		SET name = ?, newsroom_role = ?, avatar_url = ?, bio = ?, system_role = ?, status = ?
		WHERE id = ?
	`, u.Name, u.Role, u.AvatarURL, u.Bio, u.SystemRole, u.Status, u.ID); err != nil {
		return err
	}
	if before.SystemRole != u.SystemRole {
		if err := writeAudit(ctx, tx, actorID, auditRoleChanged, u.ID, u.Name, before.SystemRole, u.SystemRole); err != nil {
			return err
		}
	}
	if before.Status != u.Status {
		if err := writeAudit(ctx, tx, actorID, auditStatusChanged, u.ID, u.Name, before.Status, u.Status); err != nil {
			return err
		}
	}
	return tx.Commit()
}

func (r *NewsRepository) UpdateUserRole(ctx context.Context, actorID, id uint64, role string) error {
	tx, err := r.db.BeginTxx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	before, err := lockMember(ctx, tx, id)
	if err != nil || before.SystemRole == role {
		return err
	}
	if _, err := tx.ExecContext(ctx, `UPDATE users SET system_role = ? WHERE id = ?`, role, id); err != nil {
		return err
	}
	if err := writeAudit(ctx, tx, actorID, auditRoleChanged, id, before.Name, before.SystemRole, role); err != nil {
		return err
	}
	return tx.Commit()
}

// MemberProfile holds the public details that a member can change.
type MemberProfile struct {
	Name      string `db:"name" json:"name"`
	AvatarURL string `db:"avatar_url" json:"avatar_url"`
	Bio       string `db:"bio" json:"bio"`
}

// UpdateUserProfile keeps the slug, so links to the author page still work after a rename.
func (r *NewsRepository) UpdateUserProfile(ctx context.Context, actorID, id uint64, profile MemberProfile) error {
	tx, err := r.db.BeginTxx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	var before MemberProfile
	err = tx.GetContext(ctx, &before, `SELECT name, avatar_url, bio FROM users WHERE id = ? FOR UPDATE`, id)
	if errors.Is(err, sql.ErrNoRows) {
		return ErrNotFound
	}
	if err != nil || before == profile {
		return err
	}
	// Record first, so an entry about your own rename names you as you were.
	if before.Name != profile.Name {
		if err := writeAudit(ctx, tx, actorID, auditNameChanged, id, before.Name, before.Name, profile.Name); err != nil {
			return err
		}
	}
	var details []string
	if before.AvatarURL != profile.AvatarURL {
		details = append(details, "photo")
	}
	if before.Bio != profile.Bio {
		details = append(details, "bio")
	}
	if len(details) > 0 {
		if err := writeAudit(ctx, tx, actorID, auditProfileChanged, id, before.Name, "", strings.Join(details, " and ")); err != nil {
			return err
		}
	}
	if _, err := tx.ExecContext(ctx, `UPDATE users SET name = ?, avatar_url = ?, bio = ? WHERE id = ?`,
		profile.Name, profile.AvatarURL, profile.Bio, id); err != nil {
		return err
	}
	return tx.Commit()
}

func (r *NewsRepository) DeleteUser(ctx context.Context, actorID, id uint64) error {
	tx, err := r.beginBookmarkTx(ctx, id)
	if errors.Is(err, sql.ErrNoRows) {
		return ErrNotFound
	}
	if err != nil {
		return err
	}
	defer tx.Rollback()

	var count int
	if err := tx.GetContext(ctx, &count, `SELECT COUNT(*) FROM posts WHERE author_id = ?`, id); err != nil {
		return err
	}
	if count > 0 {
		return ErrHasRelations
	}
	ids, err := listBookmarkIDs(ctx, tx, id)
	if err != nil {
		return err
	}
	if err := changeBookmarkBatch(ctx, tx, id, ids, false); err != nil {
		return err
	}
	member, err := lockMember(ctx, tx, id)
	if err != nil {
		return err
	}
	if err := writeAudit(ctx, tx, actorID, auditMemberRemoved, id, member.Name, member.SystemRole, ""); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM users WHERE id = ?`, id); err != nil {
		return err
	}
	return tx.Commit()
}

// ================= BOOKMARKS =================

func (r *NewsRepository) ListBookmarkIDs(ctx context.Context, userID uint64) ([]uint64, error) {
	return listBookmarkIDs(ctx, r.db, userID)
}

func listBookmarkIDs(ctx context.Context, db sqlx.QueryerContext, userID uint64) ([]uint64, error) {
	var ids []uint64
	err := sqlx.SelectContext(ctx, db, &ids, `
		SELECT post_id FROM bookmarks WHERE user_id = ? ORDER BY created_at DESC, post_id DESC
	`, userID)
	return ids, err
}

func (r *NewsRepository) ListBookmarkedArticles(ctx context.Context, userID uint64) ([]domain.Article, error) {
	ids, err := r.ListBookmarkIDs(ctx, userID)
	if err != nil {
		return nil, err
	}
	return r.articlesByIDs(ctx, ids)
}

func (r *NewsRepository) PublishedPostsByIDs(ctx context.Context, ids []uint64) ([]domain.Article, error) {
	return r.articlesByIDs(ctx, ids)
}

// RelatedPostIDs picks the stories shown under a story, in the same language. The last one is
// the story published before it, wrapping around, so that every published story is linked from
// at least one other. The rest are the closest matches, preferring the same category. Parts of
// the same series are left out, because the page links to them separately.
func (r *NewsRepository) RelatedPostIDs(ctx context.Context, post *domain.Article, limit int) ([]uint64, error) {
	if limit < 1 {
		return nil, nil
	}
	const candidates = `
		FROM posts p JOIN categories c ON c.id = p.category_id
		WHERE p.status = 'published' AND c.language = ? AND p.id <> ?
		  AND p.id <> COALESCE(?, 0) AND COALESCE(p.previous_part_id, 0) <> ?
	`
	filter := []any{post.Category.Language, post.ID, post.PreviousPartID, post.ID}
	var previous uint64
	err := r.db.GetContext(ctx, &previous, `SELECT p.id `+candidates+`
		ORDER BY (p.category_id, p.published_at, p.id) < (?, ?, ?) DESC, p.category_id DESC, p.published_at DESC, p.id DESC
		LIMIT 1
	`, append(slices.Clone(filter), post.CategoryID, post.PublishedAt, post.ID)...)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	var ids []uint64
	if err := r.db.SelectContext(ctx, &ids, `SELECT p.id `+candidates+` AND p.id <> ?
		ORDER BY p.category_id = ? DESC,
		         MATCH(p.title, p.excerpt) AGAINST (? IN NATURAL LANGUAGE MODE) DESC,
		         p.view_count DESC, p.id DESC
		LIMIT ?
	`, append(slices.Clone(filter), previous, post.CategoryID, post.Title+" "+post.Excerpt, limit-1)...); err != nil {
		return nil, err
	}
	return append(ids, previous), nil
}

func (r *NewsRepository) articlesByIDs(ctx context.Context, ids []uint64) ([]domain.Article, error) {
	byID := make(map[uint64]domain.Article, len(ids))
	for start := 0; start < len(ids); start += 100 {
		end := min(start+100, len(ids))
		query, args, err := sqlx.In(`
			SELECT id, seo_title, modified_at, title, slug, excerpt, '' AS content_html, featured_image, image_caption,
			       format, video_duration, video_url, status, is_featured, is_recommended,
			       view_count, favorite_count, reading_time_min, author_id, category_id, previous_part_id, published_at
			FROM posts WHERE status = 'published' AND id IN (?)
		`, ids[start:end])
		if err != nil {
			return nil, err
		}
		var posts []domain.Article
		if err := r.db.SelectContext(ctx, &posts, r.db.Rebind(query), args...); err != nil {
			return nil, err
		}
		if err := r.hydrateArticles(ctx, posts); err != nil {
			return nil, err
		}
		for _, post := range posts {
			byID[post.ID] = post
		}
	}
	result := make([]domain.Article, 0, len(byID))
	for _, id := range ids {
		if post, ok := byID[id]; ok {
			result = append(result, post)
			delete(byID, id)
		}
	}
	return result, nil
}

// Lock the account first so overlapping bookmark changes for one reader see each other.
func (r *NewsRepository) beginBookmarkTx(ctx context.Context, userID uint64) (*sqlx.Tx, error) {
	tx, err := r.db.BeginTxx(ctx, nil)
	if err != nil {
		return nil, err
	}
	var id uint64
	if err := tx.GetContext(ctx, &id, `SELECT id FROM users WHERE id = ? FOR UPDATE`, userID); err != nil {
		_ = tx.Rollback()
		return nil, err
	}
	return tx, nil
}

func (r *NewsRepository) ChangeBookmark(ctx context.Context, userID, postID uint64, desired *bool) (bool, uint64, error) {
	tx, err := r.beginBookmarkTx(ctx, userID)
	if err != nil {
		return false, 0, err
	}
	defer tx.Rollback()

	saved, count, err := changeBookmarkTx(ctx, tx, userID, postID, desired)
	if err != nil {
		return false, 0, err
	}
	return saved, count, tx.Commit()
}

func changeBookmarkTx(ctx context.Context, tx *sqlx.Tx, userID, postID uint64, desired *bool) (bool, uint64, error) {
	var post struct {
		Status string `db:"status"`
		Count  uint64 `db:"favorite_count"`
	}
	err := tx.GetContext(ctx, &post, `SELECT status, favorite_count FROM posts WHERE id = ? FOR UPDATE`, postID)
	if errors.Is(err, sql.ErrNoRows) {
		return false, 0, ErrNotFound
	}
	if err != nil {
		return false, 0, err
	}

	var exists bool
	if err := tx.GetContext(ctx, &exists, `SELECT EXISTS(SELECT 1 FROM bookmarks WHERE user_id = ? AND post_id = ?)`, userID, postID); err != nil {
		return false, 0, err
	}
	saved := !exists
	if desired != nil {
		saved = *desired
	}
	if saved && post.Status != "published" {
		return false, 0, ErrNotFound
	}
	if saved == exists {
		return saved, post.Count, nil
	}

	if saved {
		_, err = tx.ExecContext(ctx, `INSERT INTO bookmarks (user_id, post_id) VALUES (?, ?)`, userID, postID)
		post.Count++
	} else {
		_, err = tx.ExecContext(ctx, `DELETE FROM bookmarks WHERE user_id = ? AND post_id = ?`, userID, postID)
		if post.Count > 0 {
			post.Count--
		}
	}
	if err != nil {
		return false, 0, err
	}
	_, err = tx.ExecContext(ctx, `UPDATE posts SET favorite_count = ? WHERE id = ?`, post.Count, postID)
	return saved, post.Count, err
}

func (r *NewsRepository) SyncBookmarks(ctx context.Context, userID uint64, postIDs []uint64) ([]uint64, error) {
	tx, err := r.beginBookmarkTx(ctx, userID)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	if err := changeBookmarkBatch(ctx, tx, userID, postIDs, true); err != nil {
		return nil, err
	}
	ids, err := listBookmarkIDs(ctx, tx, userID)
	if err != nil {
		return nil, err
	}
	return ids, tx.Commit()
}

func (r *NewsRepository) ClearBookmarks(ctx context.Context, userID uint64) error {
	tx, err := r.beginBookmarkTx(ctx, userID)
	if err != nil {
		return err
	}
	defer tx.Rollback()

	ids, err := listBookmarkIDs(ctx, tx, userID)
	if err != nil {
		return err
	}
	if err := changeBookmarkBatch(ctx, tx, userID, ids, false); err != nil {
		return err
	}
	return tx.Commit()
}

func changeBookmarkBatch(ctx context.Context, tx *sqlx.Tx, userID uint64, ids []uint64, saved bool) error {
	slices.Sort(ids)
	for _, id := range slices.Compact(ids) {
		if _, _, err := changeBookmarkTx(ctx, tx, userID, id, &saved); err != nil && !errors.Is(err, ErrNotFound) {
			return err
		}
	}
	return nil
}

// ================= SUBSCRIBERS, CONTACTS, STATIC PAGES, AD SLOTS =================

func (r *NewsRepository) ListSubscribers(ctx context.Context) ([]domain.Subscriber, error) {
	var list []domain.Subscriber
	err := r.db.SelectContext(ctx, &list, `
		SELECT id, email, status, source, subscribed_at
		FROM newsletter_subscribers ORDER BY subscribed_at DESC
	`)
	return list, err
}

func (r *NewsRepository) SubscribeNewsletter(ctx context.Context, email, source string) error {
	if source == "" {
		source = "website"
	}
	_, err := r.db.ExecContext(ctx, `
		INSERT INTO newsletter_subscribers (email, status, source)
		VALUES (?, 'active', ?)
		ON DUPLICATE KEY UPDATE status = 'active'
	`, strings.ToLower(strings.TrimSpace(email)), source)
	return err
}

func (r *NewsRepository) ToggleSubscriberStatus(ctx context.Context, id uint64) error {
	res, err := r.db.ExecContext(ctx, `
		UPDATE newsletter_subscribers
		SET status = IF(status = 'active', 'unsubscribed', 'active')
		WHERE id = ?
	`, id)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrNotFound
	}
	return nil
}

func (r *NewsRepository) DeleteSubscriber(ctx context.Context, id uint64) error {
	res, err := r.db.ExecContext(ctx, `DELETE FROM newsletter_subscribers WHERE id = ?`, id)
	if err != nil {
		return err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return ErrNotFound
	}
	return nil
}

func (r *NewsRepository) CreateContactMessage(ctx context.Context, m *domain.ContactMessage) error {
	res, err := r.db.ExecContext(ctx, `
		INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)
	`, m.Name, m.Email, m.Subject, m.Message)
	if err != nil {
		return err
	}
	id, _ := res.LastInsertId()
	m.ID = uint64(id)
	return nil
}

func (r *NewsRepository) ListContactMessages(ctx context.Context) ([]domain.ContactMessage, error) {
	var list []domain.ContactMessage
	err := r.db.SelectContext(ctx, &list, `SELECT id, name, email, subject, message, created_at FROM contact_messages ORDER BY created_at DESC LIMIT 100`)
	return list, err
}

func (r *NewsRepository) ListStaticPages(ctx context.Context) ([]domain.StaticPage, error) {
	var list []domain.StaticPage
	err := r.db.SelectContext(ctx, &list, `SELECT slug, title, subtitle, content_html, updated_at FROM static_pages ORDER BY slug ASC`)
	for i := range list {
		list[i].ContentHTML = util.SanitizeEditorialHTML(list[i].ContentHTML)
	}
	return list, err
}

func (r *NewsRepository) GetStaticPage(ctx context.Context, slug string) (*domain.StaticPage, error) {
	var p domain.StaticPage
	err := r.db.GetContext(ctx, &p, `SELECT slug, title, subtitle, content_html, updated_at FROM static_pages WHERE slug = ?`, slug)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	p.ContentHTML = util.SanitizeEditorialHTML(p.ContentHTML)
	return &p, nil
}

func (r *NewsRepository) UpsertStaticPage(ctx context.Context, p *domain.StaticPage) error {
	p.ContentHTML = util.SanitizeEditorialHTML(p.ContentHTML)
	_, err := r.db.ExecContext(ctx, `
		INSERT INTO static_pages (slug, title, subtitle, content_html)
		VALUES (?, ?, ?, ?)
		ON DUPLICATE KEY UPDATE title = VALUES(title), subtitle = VALUES(subtitle), content_html = VALUES(content_html)
	`, p.Slug, p.Title, p.Subtitle, p.ContentHTML)
	return err
}

func (r *NewsRepository) ListAdSlots(ctx context.Context, page string, onlyEnabled bool) ([]domain.AdSlot, error) {
	var where []string
	var args []any
	if page != "" && page != "All" {
		where = append(where, "page = ?")
		args = append(args, page)
	}
	if onlyEnabled {
		where = append(where, "enabled = 1")
	}
	whereSQL := ""
	if len(where) > 0 {
		whereSQL = "WHERE " + strings.Join(where, " AND ")
	}
	var list []domain.AdSlot
	q := fmt.Sprintf(`SELECT slot_id, name, page, dimensions, provider, enabled, code, updated_at FROM ad_slots %s ORDER BY page ASC, slot_id ASC`, whereSQL)
	err := r.db.SelectContext(ctx, &list, q, args...)
	return list, err
}

func (r *NewsRepository) UpdateAdSlot(ctx context.Context, slot *domain.AdSlot) error {
	res, err := r.db.ExecContext(ctx, `
		UPDATE ad_slots SET provider = ?, enabled = ?, code = ? WHERE slot_id = ?
	`, slot.Provider, slot.Enabled, slot.Code, slot.SlotID)
	if err != nil {
		return err
	}
	return r.requireUpdatedRow(ctx, res, `SELECT EXISTS(SELECT 1 FROM ad_slots WHERE slot_id = ?)`, slot.SlotID)
}

func (r *NewsRepository) GetTagBySlug(ctx context.Context, slug string) (*domain.Tag, error) {
	var t domain.Tag
	err := r.db.GetContext(ctx, &t, `SELECT id, name, slug FROM tags WHERE slug = ?`, slug)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, ErrNotFound
		}
		return nil, err
	}
	return &t, nil
}

func (r *NewsRepository) GetAdminStats(ctx context.Context) (*domain.AdminStats, error) {
	var stats domain.AdminStats
	query := `
		SELECT COUNT(*) AS total_posts,
		       COUNT(CASE WHEN status = 'published' THEN 1 END) AS published_posts,
		       COUNT(CASE WHEN status = 'draft' THEN 1 END) AS draft_posts,
		       COUNT(CASE WHEN status = 'scheduled' THEN 1 END) AS scheduled_posts,
		       COALESCE(SUM(view_count), 0) AS total_views,
		       COALESCE(SUM(favorite_count), 0) AS total_favorites
		FROM posts
	`
	if err := r.db.GetContext(ctx, &stats, query); err != nil {
		return nil, err
	}
	stats.CategoryPostCounts = []domain.CategoryPostCount{}
	if err := r.db.SelectContext(ctx, &stats.CategoryPostCounts, "SELECT category_id, COUNT(*) AS post_count FROM posts GROUP BY category_id"); err != nil {
		return nil, err
	}
	if err := r.db.GetContext(ctx, &stats, `
		SELECT (SELECT COUNT(*) FROM newsletter_subscribers WHERE status = 'active') AS active_subscribers,
		       (SELECT COUNT(*) FROM newsletter_subscribers) AS total_subscribers,
		       (SELECT COUNT(*) FROM ad_slots WHERE enabled = 1) AS active_ad_slots,
		       (SELECT COUNT(*) FROM ad_slots) AS total_ad_slots
	`); err != nil {
		return nil, err
	}
	return &stats, nil
}
