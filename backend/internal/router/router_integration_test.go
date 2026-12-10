package router_test

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/go-sql-driver/mysql"
	"sunflower-news/backend/internal/auth"
	"sunflower-news/backend/internal/cache"
	"sunflower-news/backend/internal/config"
	"sunflower-news/backend/internal/database"
	"sunflower-news/backend/internal/domain"
	"sunflower-news/backend/internal/repository"
	"sunflower-news/backend/internal/router"
)

func TestNewsroomWithMySQL(t *testing.T) {
	dsn := os.Getenv("SUNFLOWER_TEST_DB_DSN")
	if dsn == "" {
		t.Skip("set SUNFLOWER_TEST_DB_DSN to an empty sunflower_refactor_test database")
	}
	parsed, err := mysql.ParseDSN(dsn)
	if err != nil || parsed.DBName != "sunflower_refactor_test" {
		t.Fatal("integration test requires a dedicated sunflower_refactor_test database")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 25*time.Second)
	defer cancel()
	db, err := database.Connect(ctx, dsn)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	for i := 0; i < 2; i++ {
		if err := database.Migrate(ctx, db); err != nil {
			t.Fatal(err)
		}
	}

	repo := repository.NewNewsRepository(db)
	secret := "secret-only-for-the-mysql-test"
	sessions := auth.NewManager(secret, false)
	api := router.New(config.Config{JWTSecret: secret, UploadDir: t.TempDir()}, db, repo, cache.NewMemoryCache(), cache.NewViewBuffer())
	createUser := func(slug, role string) (*domain.Author, string) {
		t.Helper()
		user := &domain.Author{Slug: slug, Name: slug, Email: slug + "@example.test", SystemRole: role}
		if err := repo.CreateUser(ctx, user); err != nil {
			t.Fatal(err)
		}
		token, err := sessions.SignToken(user.ID, user.Email, user.Name, role, time.Hour)
		if err != nil {
			t.Fatal(err)
		}
		return user, token
	}
	admin, adminToken := createUser("admin", "admin")
	author, authorToken := createUser("author", "author")
	_, otherAuthorToken := createUser("contributor", "author")
	_, readerToken := createUser("reader", "reader")

	request := func(method, path, token, body string, want int) string {
		t.Helper()
		req := httptest.NewRequest(method, "/api/v1"+path, strings.NewReader(body))
		if token != "" {
			req.Header.Set("Authorization", "Bearer "+token)
		}
		res := httptest.NewRecorder()
		api.ServeHTTP(res, req)
		if res.Code != want {
			t.Fatalf("%s %s returned %d, want %d: %s", method, path, res.Code, want, res.Body)
		}
		return res.Body.String()
	}
	checkJSON := func(raw string, target any) {
		t.Helper()
		if err := json.Unmarshal([]byte(raw), target); err != nil {
			t.Fatal(err)
		}
	}

	category := &domain.Category{Name: "Local News", Slug: "local-news", ShowOnHome: true, SortOrder: 1}
	if err := repo.CreateCategory(ctx, category); err != nil {
		t.Fatal(err)
	}
	general := &domain.Category{Name: "General", Slug: "general", SortOrder: 2}
	if err := repo.CreateCategory(ctx, general); err != nil {
		t.Fatal(err)
	}
	createPublished := func(slug string, categoryID uint64, published time.Time, featured bool) uint64 {
		t.Helper()
		post := &domain.Article{
			Title: slug, Slug: slug, AuthorID: author.ID, CategoryID: categoryID,
			Status: "published", PublishedAt: published, IsFeatured: featured, ViewCount: 1,
			ContentHTML: `<p style="color: red">Reporting notes</p>`,
		}
		if err := repo.CreatePost(ctx, post, nil); err != nil {
			t.Fatal(err)
		}
		return post.ID
	}
	now := time.Now().UTC()
	oldID := createPublished("local-feature", category.ID, now.Add(-24*time.Hour), true)
	for i := 0; i < 101; i++ {
		createPublished(fmt.Sprintf("headline-%03d", i), general.ID, now, false)
	}

	request("GET", "/admin/users", readerToken, "", http.StatusForbidden)
	request("GET", "/admin/users", adminToken, "", http.StatusOK)
	request("POST", "/admin/users", adminToken, `{"name":"New team member","email":"team@example.test"}`, http.StatusBadRequest)
	request("POST", "/admin/posts", authorToken, fmt.Sprintf(`{"title":"Draft","category_id":%d,"status":"published"}`, category.ID), http.StatusForbidden)
	draft := request("POST", "/admin/posts", authorToken, fmt.Sprintf(`{"title":"Draft","category_id":%d,"content_html":"<p>Notes</p>"}`, category.ID), http.StatusCreated)
	var created struct{ Data domain.Article }
	checkJSON(draft, &created)
	draftPath := fmt.Sprintf("/admin/posts/%d", created.Data.ID)
	request("GET", draftPath, otherAuthorToken, "", http.StatusNotFound)
	request("PUT", draftPath, otherAuthorToken, `{"title":"Other title"}`, http.StatusForbidden)
	request("PUT", draftPath, authorToken, `{"title":"Updated draft"}`, http.StatusOK)
	request("PUT", draftPath, adminToken, `{"status":"scheduled","published_at":"2020-01-01T00:00:00Z"}`, http.StatusBadRequest)
	request("PUT", draftPath, adminToken, fmt.Sprintf(`{"status":"scheduled","published_at":%q}`, now.Add(time.Hour).Format(time.RFC3339)), http.StatusOK)
	if _, err := db.ExecContext(ctx, `UPDATE posts SET published_at = NOW() WHERE id = ?`, created.Data.ID); err != nil {
		t.Fatal(err)
	}
	if published, err := repo.PublishScheduledPosts(ctx); err != nil || published != 1 {
		t.Fatalf("PublishScheduledPosts() = %d, %v", published, err)
	}
	request("PUT", draftPath, authorToken, `{"title":"Title after publication"}`, http.StatusForbidden)

	bookmarkPath := fmt.Sprintf("/bookmarks/%d", oldID)
	for i := 0; i < 2; i++ {
		request("PUT", bookmarkPath, readerToken, `{"saved":true}`, http.StatusOK)
	}
	var saved struct{ Data []domain.Article }
	checkJSON(request("GET", "/bookmarks/articles", readerToken, "", http.StatusOK), &saved)
	if len(saved.Data) != 1 || saved.Data[0].ID != oldID || saved.Data[0].FavoriteCount != 1 {
		t.Fatalf("unexpected saved articles: %+v", saved.Data)
	}
	request("POST", "/bookmarks/sync", readerToken, fmt.Sprintf(`{"post_ids":[%d,%d]}`, oldID, oldID), http.StatusOK)
	request("DELETE", "/bookmarks", readerToken, "", http.StatusOK)
	post, err := repo.GetPostByID(ctx, oldID)
	if err != nil || post.FavoriteCount != 0 || strings.Contains(post.ContentHTML, "style=") {
		t.Fatalf("unexpected article after clearing bookmarks: %+v (%v)", post, err)
	}

	var home struct{ Data domain.HomePageData }
	checkJSON(request("GET", "/home", "", "", http.StatusOK), &home)
	if home.Data.HeroFeatured == nil || home.Data.HeroFeatured.ID != oldID || len(home.Data.Sections) != 1 ||
		home.Data.Sections[0].Category.ID != category.ID || len(home.Data.Sections[0].Articles) != 2 ||
		len(home.Data.TopAuthors) != 1 || home.Data.TopAuthors[0].ArticleCount != 103 {
		t.Fatalf("unexpected home feed totals: hero=%v sections=%d authors=%d", home.Data.HeroFeatured != nil, len(home.Data.Sections), len(home.Data.TopAuthors))
	}
	var stats struct{ Data domain.AdminStats }
	checkJSON(request("GET", "/admin/stats", adminToken, "", http.StatusOK), &stats)
	if stats.Data.TotalPosts != 103 || len(stats.Data.CategoryPostCounts) != 2 {
		t.Fatalf("unexpected aggregate stats: %+v", stats.Data)
	}

	t.Run("home sections follow database categories", func(t *testing.T) {
		addCategory := func(name, slug string, order int, visible bool) domain.Category {
			t.Helper()
			body, err := json.Marshal(map[string]any{
				"name": name, "slug": slug, "sort_order": order, "show_on_home": visible,
				"description": "Description for " + name,
			})
			if err != nil {
				t.Fatal(err)
			}
			var response struct{ Data domain.Category }
			checkJSON(request("POST", "/admin/categories", adminToken, string(body), http.StatusCreated), &response)
			return response.Data
		}
		addPost := func(categoryID uint64, title, status, format string) {
			t.Helper()
			body := fmt.Sprintf(`{"title":%q,"category_id":%d,"status":%q,"format":%q}`, title, categoryID, status, format)
			request("POST", "/admin/posts", adminToken, body, http.StatusCreated)
		}
		updateCategory := func(category domain.Category) {
			t.Helper()
			body, err := json.Marshal(category)
			if err != nil {
				t.Fatal(err)
			}
			request("PUT", fmt.Sprintf("/admin/categories/%d", category.ID), adminToken, string(body), http.StatusOK)
		}

		custom := addCategory("Science & Health", "all", 1, true)
		addPost(custom.ID, "Science reporting", "published", "article")
		hidden := addCategory("Hidden section", "hidden-section", 3, false)
		addPost(hidden.ID, "Hidden section story", "published", "article")
		video := addCategory("Videos", "videos", 5, true)
		addPost(video.ID, "Video dispatch", "published", "video")
		addCategory("Empty section", "empty-section", 6, true)
		draft := addCategory("Draft section", "draft-section", 7, true)
		addPost(draft.ID, "Unpublished story", "draft", "article")

		category.Name = "Community Reporting"
		category.Slug = "community-reporting"
		category.Description = "Updated community description"
		category.SortOrder = 4
		updateCategory(*category)
		general.ShowOnHome = true
		updateCategory(*general)

		checkJSON(request("GET", "/home", "", "", http.StatusOK), &home)
		sections := home.Data.Sections
		if len(sections) != 3 {
			t.Fatalf("expected custom, general and renamed sections, got %+v", sections)
		}
		for i, expected := range []domain.Category{custom, *general, *category} {
			section := sections[i]
			if section.Category.ID != expected.ID || section.Category.Slug != expected.Slug ||
				section.Category.Name != expected.Name || section.Category.Description != expected.Description {
				t.Fatalf("section %d did not use database category: %+v", i, section.Category)
			}
			for _, article := range section.Articles {
				if article.Category.ID != expected.ID || article.Status != "published" || article.Format != "article" {
					t.Fatalf("article does not belong in section %d: %+v", expected.ID, article)
				}
			}
		}
		if len(sections[0].Articles) != 1 || len(sections[1].Articles) != 6 {
			t.Fatal("expected exact category filtering and six latest articles per section")
		}

		custom.ShowOnHome = false
		updateCategory(custom)
		checkJSON(request("GET", "/home", "", "", http.StatusOK), &home)
		if len(home.Data.Sections) != 2 || home.Data.Sections[0].Category.ID != general.ID {
			t.Fatal("homepage did not reflect updated visibility")
		}
	})

	if _, err := db.ExecContext(ctx, `UPDATE users SET status = 'suspended' WHERE id = ?`, author.ID); err != nil {
		t.Fatal(err)
	}
	request("GET", "/admin/stats", authorToken, "", http.StatusForbidden)
	if _, err := db.ExecContext(ctx, `UPDATE users SET system_role = 'reader' WHERE id = ?`, admin.ID); err != nil {
		t.Fatal(err)
	}
	request("GET", "/admin/users", adminToken, "", http.StatusForbidden)
}
