package router_test

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/go-sql-driver/mysql"
	"storyweb/backend/internal/auth"
	"storyweb/backend/internal/cache"
	"storyweb/backend/internal/config"
	"storyweb/backend/internal/database"
	"storyweb/backend/internal/domain"
	"storyweb/backend/internal/performance"
	"storyweb/backend/internal/repository"
	"storyweb/backend/internal/router"
	"storyweb/backend/internal/setup"
	"storyweb/backend/internal/util"
)

func TestNewsroomWithMySQL(t *testing.T) {
	dsn := os.Getenv("STORYWEB_TEST_DB_DSN")
	if dsn == "" {
		t.Skip("set STORYWEB_TEST_DB_DSN to an empty storyweb_test database")
	}
	parsed, err := mysql.ParseDSN(dsn)
	if err != nil || parsed.DBName != "storyweb_test" {
		t.Fatal("integration test requires a dedicated storyweb_test database")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 60*time.Second)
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
	initialPassword := "Current-password-123"
	initialHash, err := auth.HashPassword(initialPassword)
	if err != nil {
		t.Fatal(err)
	}
	createUser := func(slug, role string) (*domain.Author, string) {
		t.Helper()
		user := &domain.Author{Slug: slug, Name: slug, Email: slug + "@example.test", SystemRole: role, PasswordHash: initialHash}
		if err := repo.CreateUser(ctx, user); err != nil {
			t.Fatal(err)
		}
		token, err := sessions.SignToken(user.ID, user.Email, user.Name, role, user.SessionVersion, time.Hour)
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
	t.Run("public author profiles include byline roles", func(t *testing.T) {
		editor, _ := createUser("byline-editor", "editor")
		for _, user := range []*domain.Author{admin, author, editor} {
			var response struct {
				Data struct {
					Author domain.Author `json:"author"`
				} `json:"data"`
			}
			checkJSON(request("GET", "/authors/"+user.Slug, "", "", http.StatusOK), &response)
			if response.Data.Author.SystemRole != user.SystemRole {
				t.Fatalf("profile %s role = %q, want %q", user.Slug, response.Data.Author.SystemRole, user.SystemRole)
			}
		}
	})

	t.Run("a new site starts with language sections and pages but no stories", func(t *testing.T) {
		var sections struct{ Data []domain.Category }
		checkJSON(request("GET", "/categories", "", "", http.StatusOK), &sections)
		languages := map[string]bool{}
		for _, section := range sections.Data {
			if !section.IsFiction || section.PostCount != 0 {
				t.Fatalf("unexpected starter section: %+v", section)
			}
			languages[section.Language] = true
		}
		if len(languages) != 3 || !languages["en"] || !languages["de"] || !languages["zh-Hant"] {
			t.Fatalf("starter languages = %v", languages)
		}
		var ads struct{ Data []domain.AdSlot }
		checkJSON(request("GET", "/ads", "", "", http.StatusOK), &ads)
		if len(ads.Data) != 0 {
			t.Fatalf("ads are on before a code is added: %+v", ads.Data)
		}
		for _, slug := range []string{"about-us", "contact-us", "cookie-policy", "privacy-policy", "terms-of-service"} {
			page := request("GET", "/pages/"+slug, "", "", http.StatusOK)
			if (slug == "about-us" || slug == "terms-of-service") && !strings.Contains(page, "fiction") {
				t.Fatalf("%s does not say that the stories are fiction: %s", slug, page)
			}
		}
		// The tests below count sections of their own.
		if _, err := db.ExecContext(ctx, `DELETE FROM categories`); err != nil {
			t.Fatal(err)
		}
		if _, err := db.ExecContext(ctx, `DELETE FROM ad_slots`); err != nil {
			t.Fatal(err)
		}
	})
	t.Run("the first administrator can sign in", func(t *testing.T) {
		if _, err := setup.CreateAdmin(ctx, repo, "not an email", "Owner"); err == nil {
			t.Fatal("an invalid email was accepted")
		}
		password, err := setup.CreateAdmin(ctx, repo, "owner@example.test", "Owner")
		if err != nil {
			t.Fatal(err)
		}
		var login struct{ Data struct{ Token string } }
		checkJSON(request("POST", "/auth/login", "", fmt.Sprintf(`{"email":"owner@example.test","password":%q}`, password), http.StatusOK), &login)
		request("GET", "/admin/users", login.Data.Token, "", http.StatusOK)
		if _, err := setup.CreateAdmin(ctx, repo, "owner@example.test", "Again"); !errors.Is(err, repository.ErrEmailExists) {
			t.Fatalf("second account with the same email returned %v", err)
		}
	})

	category := &domain.Category{Language: "en", Name: "Local News", Slug: "local-news", ShowOnHome: true, SortOrder: 1}
	if err := repo.CreateCategory(ctx, category); err != nil {
		t.Fatal(err)
	}
	general := &domain.Category{Language: "en", Name: "General", Slug: "general", SortOrder: 2}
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

	t.Run("related stories link every published story", func(t *testing.T) {
		alone := &domain.Category{Language: "en", Name: "Alone", Slug: "alone", SortOrder: 3}
		if err := repo.CreateCategory(ctx, alone); err != nil {
			t.Fatal(err)
		}
		createPublished("only-story", alone.ID, now, false)
		add := func(title, status string) {
			t.Helper()
			post := &domain.Article{Title: title, Slug: util.Slugify(title), AuthorID: author.ID, CategoryID: general.ID, Status: status, PublishedAt: now.Add(-72 * time.Hour)}
			if err := repo.CreatePost(ctx, post, nil); err != nil {
				t.Fatal(err)
			}
		}
		add("Siberian tiger tracks", "published")
		add("Siberian tiger hunting", "published")
		add("Siberian tiger draft", "draft")
		add("Siberian tiger scheduled", "scheduled")

		var published []struct{ ID, Slug string }
		if err := db.SelectContext(ctx, &published, `SELECT id, slug FROM posts WHERE status = 'published'`); err != nil {
			t.Fatal(err)
		}
		linked := make(map[string]bool)
		for _, post := range published {
			var response struct {
				Data struct{ Related []domain.Article }
			}
			checkJSON(request("GET", "/posts/"+post.Slug, "", "", http.StatusOK), &response)
			seen := map[string]bool{post.Slug: true}
			for _, story := range response.Data.Related {
				if story.Status != "published" || seen[story.Slug] {
					t.Fatalf("%s links to %s (%s)", post.Slug, story.Slug, story.Status)
				}
				seen[story.Slug], linked[story.Slug] = true, true
			}
			if len(response.Data.Related) != 4 {
				t.Fatalf("%s has %d related stories", post.Slug, len(response.Data.Related))
			}
			if post.Slug == "siberian-tiger-tracks" && response.Data.Related[0].Slug != "siberian-tiger-hunting" {
				t.Fatalf("the closest story to %s is %s", post.Slug, response.Data.Related[0].Slug)
			}
		}
		if len(linked) != len(published) {
			t.Fatalf("%d of %d stories are linked", len(linked), len(published))
		}
		if _, err := db.ExecContext(ctx, `DELETE FROM posts WHERE slug LIKE 'siberian-tiger%' OR slug = 'only-story'`); err != nil {
			t.Fatal(err)
		}
		if _, err := db.ExecContext(ctx, `DELETE FROM categories WHERE id = ?`, alone.ID); err != nil {
			t.Fatal(err)
		}
	})

	request("GET", "/admin/users", readerToken, "", http.StatusForbidden)
	request("GET", "/admin/users", adminToken, "", http.StatusOK)
	request("POST", "/admin/users", adminToken, `{"name":"New team member","email":"team@example.test"}`, http.StatusBadRequest)
	t.Run("only admins can change another account's role", func(t *testing.T) {
		target, _ := createUser("role-target", "reader")
		_, editorToken := createUser("role-editor", "editor")
		path := fmt.Sprintf("/admin/users/%d/role", target.ID)
		body := `{"system_role":"editor","name":"Ignore profile edits on this endpoint","status":"suspended"}`
		request("PATCH", path, "", body, http.StatusUnauthorized)
		for _, token := range []string{readerToken, authorToken, editorToken} {
			request("PATCH", path, token, body, http.StatusForbidden)
		}
		self := fmt.Sprintf("/admin/users/%d", admin.ID)
		request("PATCH", self+"/role", adminToken, body, http.StatusForbidden)
		request("PUT", self, adminToken, body, http.StatusForbidden)
		request("DELETE", self, adminToken, "", http.StatusForbidden)
		request("PATCH", path, adminToken, `{"system_role":"owner"}`, http.StatusBadRequest)
		request("PATCH", path, adminToken, body, http.StatusOK)
		request("PATCH", path, adminToken, body, http.StatusOK)
		updated, err := repo.GetUserByID(ctx, target.ID)
		if err != nil {
			t.Fatal(err)
		}
		if updated.SystemRole != "editor" || updated.Name != target.Name || updated.Status != target.Status {
			t.Fatal("role update should change only the system role")
		}
	})
	t.Run("members edit their own profile and admins edit any", func(t *testing.T) {
		writer, writerToken := createUser("profile-writer", "author")
		editor, editorToken := createUser("profile-editor", "editor")
		reader, readerToken := createUser("profile-reader", "reader")
		path := func(id uint64) string { return fmt.Sprintf("/admin/users/%d/profile", id) }
		body := `{"name":"  Nguyễn   Văn A ","avatar_url":"/uploads/2026/12/a.jpg","bio":" Writes stories. ","system_role":"admin","status":"suspended","slug":"taken"}`

		request("PATCH", path(writer.ID), "", body, http.StatusUnauthorized)
		request("PATCH", path(reader.ID), readerToken, body, http.StatusForbidden)
		for _, token := range []string{writerToken, editorToken} {
			request("PATCH", path(admin.ID), token, body, http.StatusForbidden)
			request("PATCH", path(reader.ID), token, body, http.StatusForbidden)
		}
		for _, bad := range []string{
			`{"name":"  "}`, `{"name":"A","avatar_url":"javascript:alert(1)"}`, `{"name":"A","avatar_url":"//evil.test/a.png"}`,
			fmt.Sprintf(`{"name":%q}`, strings.Repeat("ễ", 151)), fmt.Sprintf(`{"name":"A","bio":%q}`, strings.Repeat("ễ", 501)),
		} {
			request("PATCH", path(writer.ID), writerToken, bad, http.StatusBadRequest)
		}
		request("PATCH", path(999999), adminToken, body, http.StatusNotFound)

		for _, edit := range []struct {
			user  *domain.Author
			token string
		}{{writer, writerToken}, {editor, editorToken}, {reader, adminToken}} {
			if edit.user != reader { // Readers have no public page.
				request("GET", "/authors/"+edit.user.Slug, "", "", http.StatusOK)
			}
			request("PATCH", path(edit.user.ID), edit.token, body, http.StatusOK)
			request("PATCH", path(edit.user.ID), edit.token, body, http.StatusOK) // Nothing changed.
			got, err := repo.GetUserByID(ctx, edit.user.ID)
			if err != nil {
				t.Fatal(err)
			}
			if got.Name != "Nguyễn Văn A" || got.AvatarURL != "/uploads/2026/12/a.jpg" || got.Bio != "Writes stories." {
				t.Fatalf("profile was not saved: %+v", got)
			}
			if got.SystemRole != edit.user.SystemRole || got.Status != edit.user.Status || got.Slug != edit.user.Slug || got.Email != edit.user.Email {
				t.Fatalf("profile edit changed the account: %+v", got)
			}
			if edit.user == reader {
				continue
			}
			if page := request("GET", "/authors/"+edit.user.Slug, "", "", http.StatusOK); !strings.Contains(page, "Nguyễn Văn A") {
				t.Fatalf("author page still shows the old name: %s", page)
			}
		}
		request("PATCH", path(writer.ID), writerToken, `{"name":"Nguyễn Văn A"}`, http.StatusOK)
		request("GET", "/auth/me", writerToken, "", http.StatusOK)

		entries, err := repo.ListAuditEntries(ctx, 0, 7)
		if err != nil {
			t.Fatal(err)
		}
		var lines []string
		for _, e := range entries {
			lines = append(lines, strings.Join([]string{e.ActorName, e.Action, e.SubjectName, e.OldValue, e.NewValue}, "|"))
		}
		want := []string{
			"Nguyễn Văn A|profile_changed|Nguyễn Văn A||photo and bio",
			admin.Name + "|profile_changed|profile-reader||photo and bio",
			admin.Name + "|name_changed|profile-reader|profile-reader|Nguyễn Văn A",
			"profile-editor|profile_changed|profile-editor||photo and bio",
			"profile-editor|name_changed|profile-editor|profile-editor|Nguyễn Văn A",
			"profile-writer|profile_changed|profile-writer||photo and bio",
			"profile-writer|name_changed|profile-writer|profile-writer|Nguyễn Văn A",
		}
		if strings.Join(lines, "\n") != strings.Join(want, "\n") {
			t.Fatalf("change history = %q, want %q", lines, want)
		}
	})
	draft := request("POST", "/admin/posts", authorToken, fmt.Sprintf(`{"title":"Draft","category_id":%d,"content_html":"<p>Notes</p>"}`, category.ID), http.StatusCreated)
	var created struct{ Data domain.Article }
	checkJSON(draft, &created)
	draftPath := fmt.Sprintf("/admin/posts/%d", created.Data.ID)
	request("GET", draftPath, otherAuthorToken, "", http.StatusOK)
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
	request("PUT", draftPath, otherAuthorToken, `{"title":"Title after publication"}`, http.StatusForbidden)
	request("DELETE", draftPath, otherAuthorToken, "", http.StatusForbidden)

	t.Run("authors share admin access except for the agreed limits", func(t *testing.T) {
		writer, token := createUser("trusted-author", "author")
		_, editorToken := createUser("trusted-editor", "editor")
		member, _ := createUser("trusted-member", "reader")
		for _, page := range []string{"stats", "posts", "post-authors", "categories", "ads", "subscribers", "pages", "contacts", "performance", "users", "audit-log"} {
			request("GET", "/admin/"+page, readerToken, "", http.StatusForbidden)
			request("GET", "/admin/"+page, token, "", http.StatusOK)
			request("GET", "/admin/"+page, editorToken, "", http.StatusOK)
		}

		var section struct{ Data domain.Category }
		checkJSON(request("POST", "/admin/categories", token, `{"name":"Author section","slug":"author-section","sort_order":9}`, http.StatusCreated), &section)
		sectionPath := fmt.Sprintf("/admin/categories/%d", section.Data.ID)
		request("PUT", sectionPath, token, `{"name":"Author section two","slug":"author-section","sort_order":9}`, http.StatusOK)
		request("DELETE", sectionPath, token, "", http.StatusForbidden)
		request("DELETE", sectionPath, editorToken, "", http.StatusOK)

		memberPath := fmt.Sprintf("/admin/users/%d", member.ID)
		request("PUT", memberPath, token, `{"name":"Renamed","system_role":"reader"}`, http.StatusForbidden)
		request("PATCH", memberPath+"/role", token, `{"system_role":"author"}`, http.StatusForbidden)
		request("DELETE", memberPath, token, "", http.StatusForbidden)
		for role, want := range map[string]int{"admin": http.StatusForbidden, "editor": http.StatusForbidden, "author": http.StatusCreated, "reader": http.StatusCreated} {
			body := fmt.Sprintf(`{"name":"Added %[1]s","email":"added-%[1]s@example.test","password":"Long-password-123","system_role":%[1]q}`, role)
			request("POST", "/admin/users", token, body, want)
			request("POST", "/admin/users", editorToken, body, http.StatusForbidden)
		}
		targets := fmt.Sprintf(`{"user_ids":[%d],"article_target":0,"view_target":0}`, writer.ID)
		request("PUT", "/admin/performance/targets", token, targets, http.StatusOK)
		request("PUT", "/admin/performance/targets", editorToken, targets, http.StatusForbidden)
	})

	t.Run("authors fully manage only their own articles", func(t *testing.T) {
		writer, token := createUser("publishing-author", "author")
		send := func(method, path, token, fields string, want int) domain.Article {
			t.Helper()
			var response struct{ Data domain.Article }
			body := request(method, path, token, fmt.Sprintf(`{"title":"Own story","category_id":%d%s}`, category.ID, fields), want)
			if want < 300 {
				checkJSON(body, &response)
			}
			return response.Data
		}
		stamp := func(value time.Time) string { return value.UTC().Format(time.RFC3339) }
		justNow := func(post domain.Article) {
			t.Helper()
			if age := time.Since(post.PublishedAt).Abs(); post.Status != "published" || age > time.Minute {
				t.Fatalf("article is %s, published %s ago", post.Status, age)
			}
		}
		const original = "2026-01-15T08:00:00Z"
		const backdated = `,"status":"published","published_at":"2020-01-01T00:00:00Z"`
		later := stamp(now.Add(48 * time.Hour))

		send("POST", "/admin/posts", token, fmt.Sprintf(`,"status":"published","author_id":%d`, author.ID), http.StatusForbidden)
		live := send("POST", "/admin/posts", token, `,"slug":"own-live","is_recommended":true`+backdated, http.StatusCreated)
		justNow(live)
		if live.Author.ID != writer.ID || !live.IsRecommended {
			t.Fatalf("unexpected article: author %d, recommended %t", live.Author.ID, live.IsRecommended)
		}
		draft := send("POST", "/admin/posts", token, `,"slug":"own-draft"`, http.StatusCreated)
		justNow(send("PUT", fmt.Sprintf("/admin/posts/%d", draft.ID), token, backdated, http.StatusOK))

		// A live article can be corrected by its author, but not moved to another date.
		if _, err := db.Exec(`UPDATE posts SET published_at = '2026-01-15 08:00:00' WHERE id = ?`, live.ID); err != nil {
			t.Fatal(err)
		}
		path := fmt.Sprintf("/admin/posts/%d", live.ID)
		for _, fields := range []string{"", backdated, fmt.Sprintf(`,"status":"published","published_at":%q`, later)} {
			got := send("PUT", path, token, fields+`,"content_html":"<p>Corrected</p>"`, http.StatusOK)
			if got.Status != "published" || got.ContentHTML != "<p>Corrected</p>" || stamp(got.PublishedAt) != original {
				t.Fatalf("article is %s at %s: %s", got.Status, got.PublishedAt, got.ContentHTML)
			}
		}
		for _, fields := range []string{`,"status":"draft"`, fmt.Sprintf(`,"status":"scheduled","published_at":%q`, later), fmt.Sprintf(`,"author_id":%d`, author.ID)} {
			send("PUT", path, token, fields, http.StatusForbidden)
		}
		scheduled := send("POST", "/admin/posts", token, fmt.Sprintf(`,"slug":"own-scheduled","status":"scheduled","published_at":%q`, later), http.StatusCreated)
		for _, id := range []uint64{live.ID, draft.ID, scheduled.ID} {
			path := fmt.Sprintf("/admin/posts/%d", id)
			send("PUT", path, otherAuthorToken, "", http.StatusForbidden)
			request("DELETE", path, otherAuthorToken, "", http.StatusForbidden)
			request("DELETE", path, token, "", http.StatusOK)
			request("GET", path, adminToken, "", http.StatusNotFound)
		}
	})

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
	if home.Data.HeroFeatured == nil || home.Data.HeroFeatured.ID != oldID ||
		len(home.Data.Recommended) != 2 || len(home.Data.Latest) != 6 {
		t.Fatalf("unexpected home page: hero=%v below=%d headlines=%d", home.Data.HeroFeatured != nil, len(home.Data.Recommended), len(home.Data.Latest))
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
		hidden := addCategory("Hidden section", "hidden-section", 3, false)
		addPost(hidden.ID, "Hidden section story", "published", "article")
		video := addCategory("Videos", "videos", 5, true)
		addPost(video.ID, "Video dispatch", "published", "video")
		addCategory("Empty section", "empty-section", 6, true)
		draft := addCategory("Draft section", "draft-section", 7, true)
		addPost(draft.ID, "Unpublished story", "draft", "article")
		// More than the places above the sections, so that this section is still full.
		for i := 0; i < 16; i++ {
			addPost(custom.ID, fmt.Sprintf("Science reporting %d", i), "published", "article")
		}

		category.Name = "Community Reporting"
		category.Slug = "community-reporting"
		category.Description = "Updated community description"
		category.SortOrder = 4
		updateCategory(*category)
		general.ShowOnHome = true
		updateCategory(*general)

		checkJSON(request("GET", "/home", "", "", http.StatusOK), &home)
		sections := home.Data.Sections
		if len(sections) != 4 {
			t.Fatalf("expected custom, general, renamed and video sections, got %+v", sections)
		}
		shown := map[uint64]bool{home.Data.HeroFeatured.ID: true}
		for _, article := range append(home.Data.Recommended, home.Data.Latest...) {
			if shown[article.ID] {
				t.Fatalf("%q is on the home page twice", article.Title)
			}
			shown[article.ID] = true
		}
		for i, expected := range []domain.Category{custom, *general, *category, video} {
			section := sections[i]
			if section.Category.ID != expected.ID || section.Category.Slug != expected.Slug ||
				section.Category.Name != expected.Name || section.Category.Description != expected.Description {
				t.Fatalf("section %d did not use database category: %+v", i, section.Category)
			}
			for _, article := range section.Articles {
				if article.Category.ID != expected.ID || article.Status != "published" || shown[article.ID] {
					t.Fatalf("article does not belong in section %d: %+v", expected.ID, article)
				}
				shown[article.ID] = true
			}
		}
		if len(sections[0].Articles) != 6 || len(sections[1].Articles) != 6 || len(sections[3].Articles) != 1 {
			t.Fatal("expected exact category filtering and six latest articles per section")
		}

		custom.ShowOnHome = false
		updateCategory(custom)
		checkJSON(request("GET", "/home", "", "", http.StatusOK), &home)
		if len(home.Data.Sections) != 3 || home.Data.Sections[0].Category.ID != general.ID {
			t.Fatal("homepage did not reflect updated visibility")
		}
	})

	t.Run("saving unchanged records succeeds", func(t *testing.T) {
		target, _ := createUser("unchanged-user", "author")
		if _, err := db.ExecContext(ctx, `INSERT INTO ad_slots (slot_id, name, page, dimensions, provider, enabled, code)
			VALUES ('unchanged-slot', 'Unchanged slot', 'Global', '728x90', 'Custom HTML', 1, '<p>Ad</p>')`); err != nil {
			t.Fatal(err)
		}
		for _, tc := range []struct{ name, path, missing, body string }{
			{"category", fmt.Sprintf("/admin/categories/%d", general.ID), "/admin/categories/999999", `{"name":"General","slug":"general","sort_order":2}`},
			{"ad slot", "/admin/ads/unchanged-slot", "/admin/ads/missing-slot", `{"provider":"Custom HTML","enabled":true,"code":"<p>Ad</p>"}`},
			{"user", fmt.Sprintf("/admin/users/%d", target.ID), "/admin/users/999999", `{"name":"Unchanged","role":"Reporter","system_role":"author"}`},
		} {
			t.Run(tc.name, func(t *testing.T) {
				for i := 0; i < 2; i++ {
					request("PUT", tc.path, adminToken, tc.body, http.StatusOK)
				}
				request("PUT", tc.missing, adminToken, tc.body, http.StatusNotFound)
			})
		}
	})

	t.Run("search accepts punctuation", func(t *testing.T) {
		request("POST", "/admin/posts", adminToken, fmt.Sprintf(`{"title":"Learning C++ at night","category_id":%d,"status":"published","content_html":"<p>Compiler zebrafish lessons</p>"}`, general.ID), http.StatusCreated)
		for _, tc := range []struct {
			query string
			want  int
		}{
			{"zebrafish", 1}, {"zebraf", 1}, {"zebrafish!", 1}, {`"zebrafish`, 1}, {"(zebrafish", 1},
			{"+zebrafish*", 1}, {"zebrafish @5", 1}, {"-zebrafish", 1}, {"c++", 1}, {"C++", 1},
			{"+++", 0}, {`"""`, 0}, {"***", 0}, {"()<>~@", 0},
		} {
			t.Run(tc.query, func(t *testing.T) {
				var found struct{ Data []domain.Article }
				checkJSON(request("GET", "/search?q="+url.QueryEscape(tc.query), "", "", http.StatusOK), &found)
				if len(found.Data) != tc.want {
					t.Fatalf("search returned %d articles, want %d", len(found.Data), tc.want)
				}
			})
		}
	})

	t.Run("team performance and targets", func(t *testing.T) {
		_, editorToken := createUser("performance-editor", "editor")
		reader, _ := createUser("performance-reader", "reader")
		current := time.Now().UTC()
		month := time.Date(current.Year(), current.Month(), 1, 0, 0, 0, 0, time.UTC)
		previous, next := month.AddDate(0, -1, 0).Format("2006-01"), month.AddDate(0, 1, 0).Format("2006-01")
		load := func(month string) performance.AuthorResult {
			t.Helper()
			var response struct {
				Data struct {
					Traffic struct{ Status string }
					Authors []performance.AuthorResult
				}
			}
			checkJSON(request("GET", "/admin/performance?month="+month, editorToken, "", http.StatusOK), &response)
			if response.Data.Traffic.Status != "not_configured" {
				t.Fatalf("traffic status = %q", response.Data.Traffic.Status)
			}
			for _, result := range response.Data.Authors {
				if result.ID == author.ID {
					return result
				}
			}
			t.Fatal("author is missing from the report")
			return performance.AuthorResult{}
		}
		save := func(token, month string, ids string, articles, views, want int) {
			t.Helper()
			request("PUT", "/admin/performance/targets", token,
				fmt.Sprintf(`{"month":%q,"user_ids":[%s],"article_target":%d,"view_target":%d}`, month, ids, articles, views), want)
		}
		request("GET", "/admin/performance", readerToken, "", http.StatusForbidden)
		for _, bad := range []string{next, "2001-01", "december"} {
			request("GET", "/admin/performance?month="+bad, editorToken, "", http.StatusBadRequest)
		}
		id := fmt.Sprint(author.ID)
		save(editorToken, previous, id, 1, 1, http.StatusForbidden)
		save(adminToken, previous, id, -1, 1, http.StatusBadRequest)
		save(adminToken, previous, "", 1, 1, http.StatusBadRequest)
		save(adminToken, previous, fmt.Sprintf("%s,%d", id, reader.ID), 1, 1, http.StatusNotFound)
		request("PUT", "/admin/performance/targets", adminToken, fmt.Sprintf(`{"month":%q,"user_ids":[%s]}`, previous, id), http.StatusBadRequest)
		if got := load(previous); got.ArticleTarget != 0 || got.KPIStatus != performance.StatusNone {
			t.Fatalf("rejected targets were saved: %+v", got)
		}
		// Targets carry forward until a later month replaces them.
		for i := 0; i < 2; i++ {
			save(adminToken, previous, fmt.Sprintf("%s,%d,%s", id, admin.ID, id), 5, 0, http.StatusOK)
		}
		if got := load(""); got.ArticleTarget != 5 || got.KPIStatus != performance.StatusAchieved || got.Views != nil {
			t.Fatalf("target did not carry forward: %+v", got)
		}
		save(adminToken, month.Format("2006-01"), id, 9000, 0, http.StatusOK)
		if got := load(previous); got.ArticleTarget != 5 {
			t.Fatalf("a later target changed an earlier month: %+v", got)
		}
		if got := load(""); got.ArticleTarget != 9000 {
			t.Fatalf("later target was ignored: %+v", got)
		}
	})

	t.Run("changes that affect credit are recorded", func(t *testing.T) {
		_, editorToken := createUser("audit-editor", "editor")
		first, firstToken := createUser("audit-first", "author")
		second, _ := createUser("audit-second", "author")
		type entry = repository.AuditEntry
		list := func(query string) (entries []entry, more bool) {
			t.Helper()
			var response struct {
				Data struct {
					Entries []entry
					HasMore bool `json:"has_more"`
				}
			}
			checkJSON(request("GET", "/admin/audit-log"+query, adminToken, "", http.StatusOK), &response)
			return response.Data.Entries, response.Data.HasMore
		}
		request("GET", "/admin/audit-log", readerToken, "", http.StatusForbidden)
		request("GET", "/admin/audit-log?before=x", adminToken, "", http.StatusBadRequest)
		start, _ := list("")
		// latest returns the entries added since the subtest began, oldest first.
		latest := func() []string {
			t.Helper()
			entries, _ := list("")
			var lines []string
			for _, e := range entries {
				if len(start) > 0 && e.ID <= start[0].ID {
					break
				}
				lines = append([]string{strings.Join([]string{e.ActorName, e.Action, e.SubjectName, e.OldValue, e.NewValue}, "|")}, lines...)
			}
			return lines
		}

		published := time.Now().UTC().Add(-48 * time.Hour).Truncate(time.Second)
		post := &domain.Article{Title: "Audited", Slug: "audited", Status: "published", AuthorID: first.ID, CategoryID: general.ID, PublishedAt: published}
		if err := repo.CreatePost(ctx, post, nil); err != nil {
			t.Fatal(err)
		}
		path := fmt.Sprintf("/admin/posts/%d", post.ID)
		save := func(token, fields string, want int) {
			t.Helper()
			request("PUT", path, token, `{"title":"Audited"`+fields+`}`, want)
		}
		save(editorToken, "", http.StatusOK) // Nothing relevant changed.
		save(editorToken, fmt.Sprintf(`,"published_at":%q`, published.Truncate(time.Minute).Format(time.RFC3339)), http.StatusOK)
		save(firstToken, fmt.Sprintf(`,"author_id":%d`, second.ID), http.StatusForbidden)
		save(editorToken, `,"author_id":999999`, http.StatusBadRequest)
		if got := latest(); len(got) != 0 {
			t.Fatalf("unexpected entries: %v", got)
		}
		moved := published.Truncate(time.Minute).Add(-24 * time.Hour)
		save(editorToken, fmt.Sprintf(`,"author_id":%d`, second.ID), http.StatusOK)
		save(editorToken, fmt.Sprintf(`,"published_at":%q`, moved.Format(time.RFC3339)), http.StatusOK)
		save(editorToken, `,"status":"draft"`, http.StatusOK)
		save(editorToken, `,"status":"published"`, http.StatusOK)
		request("DELETE", path, editorToken, "", http.StatusOK)

		role := fmt.Sprintf("/admin/users/%d/role", second.ID)
		request("PATCH", role, adminToken, `{"system_role":"author"}`, http.StatusOK)
		request("PATCH", role, adminToken, `{"system_role":"editor"}`, http.StatusOK)
		targets := fmt.Sprintf(`{"month":%q,"user_ids":[%d],"article_target":4,"view_target":100}`, time.Now().UTC().Format("2006-01"), second.ID)
		request("PUT", "/admin/performance/targets", adminToken, targets, http.StatusOK)
		request("PUT", "/admin/performance/targets", adminToken, targets, http.StatusOK)
		request("POST", "/admin/users", adminToken, `{"name":"Audit new","email":"audit-new@example.test","password":"Long-enough-password-1","system_role":"author"}`, http.StatusCreated)
		request("DELETE", fmt.Sprintf("/admin/users/%d", second.ID), adminToken, "", http.StatusOK)

		want := []string{
			"audit-editor|author_changed|Audited|audit-first|audit-second",
			fmt.Sprintf("audit-editor|publish_date_changed|Audited|%s|%s", published.Truncate(time.Minute).Format(time.RFC3339), moved.Format(time.RFC3339)),
			"audit-editor|article_unpublished|Audited|published|draft",
			"audit-editor|article_deleted|Audited|audit-second|",
			"admin|role_changed|audit-second|author|editor",
			"admin|targets_changed|audit-second|0 articles, 0 views|4 articles, 100 views from " + time.Now().UTC().Format("2006-01"),
			"admin|member_added|Audit new||author",
			"admin|member_removed|audit-second|editor|",
		}
		if got := latest(); !slices.Equal(got, want) {
			t.Fatalf("history =\n%s\nwant\n%s", strings.Join(got, "\n"), strings.Join(want, "\n"))
		}

		for i := 0; i < 60; i++ {
			request("PATCH", fmt.Sprintf("/admin/users/%d/role", first.ID), adminToken, []string{`{"system_role":"editor"}`, `{"system_role":"author"}`}[i%2], http.StatusOK)
		}
		page, more := list("")
		if len(page) != 50 || !more {
			t.Fatalf("first page has %d entries, more = %v", len(page), more)
		}
		if next, _ := list(fmt.Sprintf("?before=%d", page[49].ID)); len(next) == 0 || next[0].ID >= page[49].ID {
			t.Fatal("second page does not continue the first")
		}
	})

	t.Run("stories in several languages and parts", func(t *testing.T) {
		section := func(name, language string) uint64 {
			t.Helper()
			var response struct{ Data domain.Category }
			body := fmt.Sprintf(`{"name":%q,"language":%q,"is_fiction":true,"sort_order":20}`, name, language)
			checkJSON(request("POST", "/admin/categories", adminToken, body, http.StatusCreated), &response)
			if response.Data.Language != language || !response.Data.IsFiction {
				t.Fatalf("section was saved as %+v", response.Data)
			}
			return response.Data.ID
		}
		request("POST", "/admin/categories", adminToken, `{"name":"Bad","language":"not a language"}`, http.StatusBadRequest)
		chinese, german := section("中文故事", "zh-Hant"), section("Deutsche Geschichten", "de")
		save := func(method string, id uint64, title string, section uint64, fields string, want int) domain.Article {
			t.Helper()
			path := "/admin/posts"
			if id != 0 {
				path += fmt.Sprintf("/%d", id)
			}
			body := request(method, path, adminToken, fmt.Sprintf(`{"title":%q,"category_id":%d,"status":"published","content_html":"<p>內容</p>"%s}`, title, section, fields), want)
			var response struct{ Data domain.Article }
			if want < 300 {
				checkJSON(body, &response)
			}
			return response.Data
		}
		type page struct {
			Data struct {
				Article           domain.Article
				Related, Trending []domain.Article
				Parts             *domain.StoryParts
			}
		}
		read := func(slug string) (p page) {
			t.Helper()
			checkJSON(request("GET", "/posts/"+url.PathEscape(slug), "", "", http.StatusOK), &p)
			return p
		}
		after := func(id uint64) string { return fmt.Sprintf(`,"previous_part_id":%d`, id) }

		first := save("POST", 0, "被藏起來的文件", chinese, "", http.StatusCreated)
		if first.Slug != "被藏起來的文件" {
			t.Fatalf("Chinese address = %q", first.Slug)
		}
		if again := save("POST", 0, "被藏起來的文件", chinese, "", http.StatusCreated); again.Slug != "被藏起來的文件-2" {
			t.Fatalf("a repeated title got the address %q", again.Slug)
		}
		// Some browsers and tools send lowercase escapes.
		request("GET", "/posts/"+strings.ToLower(url.PathEscape(first.Slug)), "", "", http.StatusOK)
		request("POST", "/posts/"+url.PathEscape(first.Slug)+"/view", "", "", http.StatusAccepted)
		if read(first.Slug).Data.Parts != nil {
			t.Fatal("a story on its own has parts")
		}

		second := save("POST", 0, "被藏起來的文件 第二部", chinese, after(first.ID)+`,"status":"draft"`, http.StatusCreated)
		if read(first.Slug).Data.Parts != nil {
			t.Fatal("the first part links to a draft")
		}
		save("PUT", second.ID, second.Title, chinese, "", http.StatusOK)
		third := save("POST", 0, "被藏起來的文件 第三部", chinese, after(second.ID), http.StatusCreated)
		middle := read(second.Slug).Data.Parts
		if middle == nil || middle.Number != 2 || middle.Previous == nil || middle.Previous.ID != first.ID || middle.Next == nil || middle.Next.ID != third.ID {
			t.Fatalf("second part is %+v", middle)
		}
		if parts := read(first.Slug).Data.Parts; parts == nil || parts.Number != 1 || parts.Previous != nil || parts.Next.ID != second.ID {
			t.Fatalf("first part is %+v", parts)
		}

		other := save("POST", 0, "Größe und Glück", german, "", http.StatusCreated)
		if other.Slug != "groesse-und-glueck" {
			t.Fatalf("German address = %q", other.Slug)
		}
		save("PUT", first.ID, first.Title, chinese, after(third.ID), http.StatusBadRequest) // A loop.
		save("PUT", first.ID, first.Title, chinese, after(first.ID), http.StatusBadRequest)
		save("PUT", other.ID, other.Title, german, after(third.ID), http.StatusBadRequest) // Another language.
		save("PUT", first.ID, first.Title, german, "", http.StatusBadRequest)              // Would leave part two behind.
		save("POST", 0, "另一個第二部", chinese, after(first.ID), http.StatusBadRequest)         // Already continued.
		save("POST", 0, "沒有上一部", chinese, after(999999), http.StatusBadRequest)            // Missing.
		save("PUT", third.ID, third.Title, chinese, "", http.StatusOK)                     // Keeps its part.
		if parts := read(third.Slug).Data.Parts; parts == nil || parts.Number != 3 {
			t.Fatalf("third part is %+v", parts)
		}

		for i := 0; i < 6; i++ {
			save("POST", 0, fmt.Sprintf("短篇 %d", i), chinese, "", http.StatusCreated)
		}
		linked := map[uint64]bool{}
		var stories []struct {
			ID   uint64
			Slug string
		}
		if err := db.SelectContext(ctx, &stories, `SELECT id, slug FROM posts WHERE category_id = ? AND status = 'published'`, chinese); err != nil {
			t.Fatal(err)
		}
		for _, story := range stories {
			data := read(story.Slug).Data
			for _, list := range [][]domain.Article{data.Related, data.Trending} {
				for _, item := range list {
					if item.Category.Language != "zh-Hant" {
						t.Fatalf("%s suggests %s in %s", story.Slug, item.Slug, item.Category.Language)
					}
				}
			}
			for _, item := range data.Related {
				if data.Parts != nil && (data.Parts.Previous != nil && item.ID == data.Parts.Previous.ID || data.Parts.Next != nil && item.ID == data.Parts.Next.ID) {
					t.Fatalf("%s suggests its own next or previous part", story.Slug)
				}
				linked[item.ID] = true
			}
			if len(data.Related) != 4 {
				t.Fatalf("%s has %d related stories", story.Slug, len(data.Related))
			}
		}
		if len(linked) != len(stories) {
			t.Fatalf("%d of %d stories are linked", len(linked), len(stories))
		}
		if len(read(other.Slug).Data.Related) != 0 {
			t.Fatal("the only German story suggests stories in other languages")
		}

		save("PUT", third.ID, third.Title, chinese, after(0), http.StatusOK)
		if read(third.Slug).Data.Parts != nil {
			t.Fatal("the third part was not separated")
		}
		request("DELETE", fmt.Sprintf("/admin/posts/%d", first.ID), adminToken, "", http.StatusOK)
		if read(second.Slug).Data.Parts != nil {
			t.Fatal("the second part still points at a deleted story")
		}
		var found struct{ Data []domain.Article }
		checkJSON(request("GET", "/search?q="+url.QueryEscape("藏起來"), "", "", http.StatusOK), &found)
		if len(found.Data) != 3 {
			t.Fatalf("Chinese search found %d stories", len(found.Data))
		}
	})

	if _, err := db.ExecContext(ctx, `UPDATE users SET status = 'suspended' WHERE id = ?`, author.ID); err != nil {
		t.Fatal(err)
	}
	request("GET", "/admin/stats", authorToken, "", http.StatusForbidden)
	request("PUT", "/auth/password", authorToken, `{}`, http.StatusForbidden)
	if _, err := db.ExecContext(ctx, `UPDATE users SET system_role = 'reader' WHERE id = ?`, admin.ID); err != nil {
		t.Fatal(err)
	}
	request("GET", "/admin/users", adminToken, "", http.StatusForbidden)

	t.Run("password changes require verification and revoke old sessions", func(t *testing.T) {
		request("PUT", "/auth/password", "", `{}`, http.StatusUnauthorized)
		for _, role := range []string{"admin", "editor", "author", "reader"} {
			t.Run(role, func(t *testing.T) {
				user, token := createUser("password-"+role, role)
				request("PUT", "/auth/password", token, `{`, http.StatusBadRequest)
				for _, passwords := range []struct{ current, next string }{
					{"", "Updated-password-456"},
					{"incorrect-password", "Updated-password-456"},
					{initialPassword, "short"},
					{initialPassword, strings.Repeat("x", 73)},
					{initialPassword, strings.Repeat("界", 25)},
					{initialPassword, "界界界"},
					{initialPassword, initialPassword},
				} {
					body, _ := json.Marshal(map[string]string{"current_password": passwords.current, "new_password": passwords.next})
					request("PUT", "/auth/password", token, string(body), http.StatusBadRequest)
				}
				request("GET", "/auth/me", token, "", http.StatusOK)

				newPassword := "Updated-password-456"
				body, _ := json.Marshal(map[string]string{"current_password": initialPassword, "new_password": newPassword})
				req := httptest.NewRequest(http.MethodPut, "/api/v1/auth/password", strings.NewReader(string(body)))
				req.Header.Set("Authorization", "Bearer "+token)
				res := httptest.NewRecorder()
				api.ServeHTTP(res, req)
				if res.Code != http.StatusOK {
					t.Fatalf("password update returned %d: %s", res.Code, res.Body)
				}
				cookies := res.Result().Cookies()
				if len(cookies) != 1 || cookies[0].Name != auth.CookieName || cookies[0].MaxAge >= 0 {
					t.Fatal("password update did not clear the session cookie")
				}
				updated, err := repo.GetUserByEmail(ctx, user.Email)
				if err != nil {
					t.Fatal(err)
				}
				if updated.SessionVersion != 1 || !auth.CheckPassword(updated.PasswordHash, newPassword) || auth.CheckPassword(updated.PasswordHash, initialPassword) {
					t.Fatal("password was not securely replaced with a new session version")
				}
				request("GET", "/auth/me", token, "", http.StatusUnauthorized)
				cookieRequest := httptest.NewRequest(http.MethodGet, "/api/v1/auth/me", nil)
				cookieRequest.AddCookie(&http.Cookie{Name: auth.CookieName, Value: token})
				cookieResponse := httptest.NewRecorder()
				api.ServeHTTP(cookieResponse, cookieRequest)
				if cookieResponse.Code != http.StatusUnauthorized {
					t.Fatal("old session cookie was not revoked")
				}
				request("GET", "/bookmarks", token, "", http.StatusUnauthorized)
				request("GET", "/admin/stats", token, "", http.StatusUnauthorized)
				request("PUT", "/auth/password", token, string(body), http.StatusUnauthorized)
				request("POST", "/auth/login", "", fmt.Sprintf(`{"email":%q,"password":%q}`, user.Email, initialPassword), http.StatusUnauthorized)
				var login struct{ Data struct{ Token string } }
				checkJSON(request("POST", "/auth/login", "", fmt.Sprintf(`{"email":%q,"password":%q}`, user.Email, newPassword), http.StatusOK), &login)
				claims, err := sessions.ParseToken(login.Data.Token)
				if err != nil || claims.SessionVersion != 1 {
					t.Fatal("new login did not use the updated session version")
				}
				request("GET", "/auth/me", login.Data.Token, "", http.StatusOK)
				if err := repo.ChangePassword(ctx, user.ID, initialHash, initialHash); !errors.Is(err, repository.ErrConflict) {
					t.Fatalf("stale password overwrite returned %v, want conflict", err)
				}
				request("GET", "/auth/me", login.Data.Token, "", http.StatusOK)
			})
		}
		t.Run("concurrent password updates", func(t *testing.T) {
			user, _ := createUser("password-race", "reader")
			hash, err := auth.HashPassword("Concurrent-password-123")
			if err != nil {
				t.Fatal(err)
			}
			start := make(chan struct{})
			results := make(chan error, 2)
			for i := 0; i < 2; i++ {
				go func() {
					<-start
					results <- repo.ChangePassword(ctx, user.ID, initialHash, hash)
				}()
			}
			close(start)
			succeeded, conflicted := 0, 0
			for i := 0; i < 2; i++ {
				switch err := <-results; {
				case err == nil:
					succeeded++
				case errors.Is(err, repository.ErrConflict):
					conflicted++
				default:
					t.Fatal(err)
				}
			}
			updated, err := repo.GetUserByID(ctx, user.ID)
			if err != nil || succeeded != 1 || conflicted != 1 || updated.SessionVersion != 1 {
				t.Fatal("concurrent password changes must update the account exactly once")
			}
		})
	})
}
