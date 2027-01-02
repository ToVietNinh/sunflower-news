package router_test

import (
	"context"
	"encoding/json"
	"net/http/httptest"
	"os"
	"slices"
	"testing"

	"github.com/go-sql-driver/mysql"
	"sunflower-news/backend/internal/cache"
	"sunflower-news/backend/internal/config"
	"sunflower-news/backend/internal/database"
	"sunflower-news/backend/internal/domain"
	"sunflower-news/backend/internal/handler"
	"sunflower-news/backend/internal/repository"
	"sunflower-news/backend/internal/router"
)

func TestSitemapWithMySQL(t *testing.T) {
	dsn := os.Getenv("SUNFLOWER_TEST_DB_DSN")
	if dsn == "" {
		t.Skip("set SUNFLOWER_TEST_DB_DSN to dedicated sunflower_refactor_test database")
	}
	parsed, err := mysql.ParseDSN(dsn)
	if err != nil || parsed.DBName != "sunflower_refactor_test" {
		t.Fatal("requires dedicated test database")
	}
	ctx := context.Background()
	db, err := database.Connect(ctx, dsn)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = db.Close() })
	if err := database.Migrate(ctx, db); err != nil {
		t.Fatal(err)
	}
	result, err := db.Exec("INSERT INTO users (name,slug,email,password_hash,bio) VALUES ('SEO','seo-fixture','seo@example.test','unused','')")
	if err != nil {
		t.Fatal(err)
	}
	userID, _ := result.LastInsertId()
	result, err = db.Exec("INSERT INTO categories (name,slug,description) VALUES ('SEO','seo-fixture','')")
	if err != nil {
		t.Fatal(err)
	}
	categoryID, _ := result.LastInsertId()
	t.Cleanup(func() {
		db.Exec("DELETE FROM posts WHERE author_id=?", userID)
		db.Exec("DELETE FROM categories WHERE id=?", categoryID)
		db.Exec("DELETE FROM users WHERE id=?", userID)
	})
	_, err = db.Exec("INSERT INTO posts (title,slug,excerpt,content_html,content_plain,status,author_id,category_id) VALUES ('Public','seo-public','excerpt','body','body','published',?,?),('Draft','seo-draft','','','','draft',?,?),('Future','seo-scheduled','','','','scheduled',?,?)", userID, categoryID, userID, categoryID, userID, categoryID)
	if err != nil {
		t.Fatal(err)
	}
	result, err = db.Exec("INSERT INTO tags (name,slug) VALUES ('SEO','seo-fixture')")
	if err != nil {
		t.Fatal(err)
	}
	tagID, _ := result.LastInsertId()
	t.Cleanup(func() { db.Exec("DELETE FROM tags WHERE id=?", tagID) })
	for _, query := range []string{
		"UPDATE posts SET published_at='2025-01-01', modified_at='2025-01-03', content_html='<h1>Public</h1><h1>Part 1</h1><p>Story</p>' WHERE slug='seo-public'",
		"UPDATE posts SET view_count=view_count+1, favorite_count=favorite_count+1 WHERE slug='seo-public'",
		`INSERT INTO posts (title,slug,excerpt,content_html,content_plain,status,author_id,category_id,published_at)
		 SELECT 'Newer','seo-newer','excerpt','body','body','published',author_id,category_id,'2025-01-02'
		 FROM posts WHERE slug='seo-public'`,
		"INSERT INTO post_tags SELECT p.id,t.id FROM posts p JOIN tags t ON t.slug='seo-fixture' WHERE p.slug IN ('seo-public','seo-newer')",
	} {
		if _, err := db.Exec(query); err != nil {
			t.Fatal(err)
		}
	}
	api := router.New(config.Config{JWTSecret: "sitemap-test", UploadDir: t.TempDir()}, db, repository.NewNewsRepository(db), cache.NewMemoryCache(), cache.NewViewBuffer())
	var payload struct {
		Data []string
		Meta handler.PageMeta
	}
	res := httptest.NewRecorder()
	api.ServeHTTP(res, httptest.NewRequest("GET", "/api/v1/sitemap", nil))
	if res.Code != 200 {
		t.Fatal(res.Code, res.Body.String())
	}
	if err := json.Unmarshal(res.Body.Bytes(), &payload); err != nil {
		t.Fatal(err)
	}
	for _, path := range []string{"/seo-public", "/seo-newer", "/category/seo-fixture", "/author/seo-fixture", "/tag/seo-fixture"} {
		if !slices.Contains(payload.Data, path) {
			t.Fatalf("missing %s", path)
		}
	}
	if dates := payload.Meta.LastMod; dates["/seo-public"] != "2025-01-03T00:00:00Z" ||
		dates["/seo-newer"] != "2025-01-02T00:00:00Z" || dates["/category/seo-fixture"] != "" {
		t.Fatalf("unexpected editorial dates: %v", dates)
	}
	for _, path := range []string{"/seo-draft", "/seo-scheduled"} {
		if slices.Contains(payload.Data, path) {
			t.Fatalf("private URL exposed %s", path)
		}
	}
	res = httptest.NewRecorder()
	api.ServeHTTP(res, httptest.NewRequest("GET", "/api/v1/sitemap?page=0", nil))
	if res.Code != 400 {
		t.Fatal("invalid page accepted")
	}
	res = httptest.NewRecorder()
	api.ServeHTTP(res, httptest.NewRequest("GET", "/api/v1/posts/seo-public", nil))
	var detail struct {
		Data struct{ Article domain.Article }
	}
	if err := json.Unmarshal(res.Body.Bytes(), &detail); err != nil || res.Code != 200 ||
		detail.Data.Article.ContentHTML != "<h2>Part 1</h2><p>Story</p>" {
		t.Fatalf("unexpected article body: %s", res.Body.String())
	}
	for _, endpoint := range []string{"categories", "authors", "tags"} {
		t.Run(endpoint, func(t *testing.T) {
			res := httptest.NewRecorder()
			api.ServeHTTP(res, httptest.NewRequest("GET", "/api/v1/"+endpoint+"/seo-fixture?page=2&limit=1&summary=true", nil))
			var archive struct {
				Data struct{ Articles []domain.Article }
				Meta handler.PageMeta
			}
			if err := json.Unmarshal(res.Body.Bytes(), &archive); res.Code != 200 || err != nil {
				t.Fatalf("archive response: %d %s", res.Code, res.Body.String())
			}
			articles := archive.Data.Articles
			if archive.Meta.Page != 2 || archive.Meta.TotalPages != 2 || archive.Meta.Total != 2 ||
				len(articles) != 1 || articles[0].Slug != "seo-public" || articles[0].ContentHTML != "" {
				t.Fatalf("unexpected archive: %+v", archive)
			}
		})
	}
}
