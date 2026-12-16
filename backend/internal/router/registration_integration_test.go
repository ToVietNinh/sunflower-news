package router_test

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"regexp"
	"strings"
	"testing"
	"time"

	"github.com/go-sql-driver/mysql"
	"sunflower-news/backend/internal/cache"
	"sunflower-news/backend/internal/config"
	"sunflower-news/backend/internal/database"
	"sunflower-news/backend/internal/repository"
	"sunflower-news/backend/internal/router"
)

func TestEmailVerificationWithMySQL(t *testing.T) {
	dsn := os.Getenv("SUNFLOWER_TEST_DB_DSN")
	if dsn == "" {
		t.Skip("set SUNFLOWER_TEST_DB_DSN to an empty sunflower_refactor_test database")
	}
	parsed, err := mysql.ParseDSN(dsn)
	if err != nil || parsed.DBName != "sunflower_refactor_test" {
		t.Fatal("requires dedicated sunflower_refactor_test database")
	}
	ctx, cancel := context.WithTimeout(context.Background(), time.Minute)
	defer cancel()
	db, err := database.Connect(ctx, dsn)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	if err := database.Migrate(ctx, db); err != nil {
		t.Fatal(err)
	}

	port, messages := resetMailSink(t, false)
	cfg := config.Config{JWTSecret: "registration-test", UploadDir: t.TempDir(), FrontendURL: "https://news.example.test",
		SMTPHost: "127.0.0.1", SMTPPort: port, SMTPFrom: "WonderBuzz365 <news@example.test>", SMTPTLSMode: "none"}
	repo := repository.NewNewsRepository(db)
	api := router.New(cfg, db, repo, cache.NewMemoryCache(), cache.NewViewBuffer())
	request := func(path string, payload map[string]string, status int) *httptest.ResponseRecorder {
		t.Helper()
		body, _ := json.Marshal(payload)
		req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/"+path, strings.NewReader(string(body)))
		reply := httptest.NewRecorder()
		api.ServeHTTP(reply, req)
		if reply.Code != status {
			t.Fatalf("%s: got %d, want %d: %s", path, reply.Code, status, reply.Body)
		}
		return reply
	}
	tokenFromMail := func(email string) string {
		t.Helper()
		select {
		case message := <-messages:
			pattern := regexp.MustCompile(`https://news\.example\.test/register/verify#token=([A-Za-z0-9_-]{43})`)
			match := pattern.FindStringSubmatch(message)
			if len(match) != 2 || !strings.Contains(message, "To: "+email+"\r\n") {
				t.Fatal("verification message does not contain the expected recipient and link")
			}
			return match[1]
		case <-time.After(3 * time.Second):
			t.Fatal("verification email was not sent")
			return ""
		}
	}
	moveTokenTime := func(email string, expire bool) {
		t.Helper()
		expiresAt := "expires_at"
		if expire {
			expiresAt = "UTC_TIMESTAMP(6) - INTERVAL 1 SECOND"
		}
		if _, err := db.ExecContext(ctx, "UPDATE registration_tokens SET requested_at = UTC_TIMESTAMP(6) - INTERVAL 2 MINUTE, expires_at = "+expiresAt+" WHERE email = ?", email); err != nil {
			t.Fatal(err)
		}
	}

	email := "verify-reader-" + time.Now().Format("150405.000000000") + "@example.test"
	password := "Verified-reader-456"
	credentials := map[string]string{"email": email, "password": password}
	start := map[string]string{"email": email, "password": "unused-initial-password"}
	reply := request("register", start, http.StatusAccepted)
	initialResponse := reply.Body.String()
	if len(reply.Result().Cookies()) != 0 {
		t.Fatal("register issued a session before verification")
	}
	original := tokenFromMail(email)
	if strings.Contains(reply.Body.String(), original) {
		t.Fatal("register returned the private verification token")
	}
	if _, err := repo.GetUserByEmail(ctx, email); err != repository.ErrNotFound {
		t.Fatalf("a user exists before verification or lookup failed: %v", err)
	}
	request("login", credentials, http.StatusUnauthorized)
	request("register", start, http.StatusAccepted)
	select {
	case <-messages:
		t.Fatal("register sent another email during the cooldown")
	case <-time.After(200 * time.Millisecond):
	}

	moveTokenTime(email, false)
	request("register", start, http.StatusAccepted)
	replacement := tokenFromMail(email)
	if replacement == original {
		t.Fatal("requesting a new link reused the original token")
	}
	finish := map[string]string{"name": "Verified Reader", "password": password, "email": "another@example.test", "token": original}
	request("verify-email", finish, http.StatusBadRequest)
	finish["token"] = replacement
	moveTokenTime(email, true)
	request("verify-email", finish, http.StatusBadRequest)

	request("register", start, http.StatusAccepted)
	finish["token"] = tokenFromMail(email)
	reply = request("verify-email", finish, http.StatusCreated)
	if len(reply.Result().Cookies()) != 0 {
		t.Fatal("verification unexpectedly issued a session")
	}
	var verified bool
	if err := db.GetContext(ctx, &verified, `SELECT email_verified_at IS NOT NULL FROM users WHERE email = ?`, email); err != nil || !verified {
		t.Fatalf("verified mailbox was not stored: verified=%t, err=%v", verified, err)
	}
	request("verify-email", finish, http.StatusBadRequest)
	request("login", credentials, http.StatusOK)
	request("login", start, http.StatusUnauthorized)
	if existingReply := request("register", start, http.StatusAccepted); existingReply.Body.String() != initialResponse {
		t.Fatal("registration response reveals that the account already exists")
	}
	var tokenExists bool
	if err := db.GetContext(ctx, &tokenExists, `SELECT EXISTS(SELECT 1 FROM registration_tokens WHERE email = ?)`, email); err != nil || tokenExists {
		t.Fatalf("registration issued a link for an existing account: exists=%t, err=%v", tokenExists, err)
	}
}
