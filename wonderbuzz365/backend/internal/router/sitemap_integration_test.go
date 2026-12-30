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
	api := router.New(config.Config{JWTSecret: "sitemap-test", UploadDir: t.TempDir()}, db, repository.NewNewsRepository(db), cache.NewMemoryCache(), cache.NewViewBuffer())
	var payload struct {
		Data []string
		Meta struct{ Total int }
	}
	res := httptest.NewRecorder()
	api.ServeHTTP(res, httptest.NewRequest("GET", "/api/v1/sitemap", nil))
	if res.Code != 200 {
		t.Fatal(res.Code, res.Body.String())
	}
	if err := json.Unmarshal(res.Body.Bytes(), &payload); err != nil {
		t.Fatal(err)
	}
	for _, path := range []string{"/seo-public", "/category/seo-fixture", "/author/seo-fixture"} {
		if !slices.Contains(payload.Data, path) {
			t.Fatalf("missing %s", path)
		}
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
}
