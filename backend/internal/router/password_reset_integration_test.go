package router_test

import (
	"bufio"
	"context"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"regexp"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/go-sql-driver/mysql"
	"sunflower-news/backend/internal/auth"
	"sunflower-news/backend/internal/cache"
	"sunflower-news/backend/internal/config"
	"sunflower-news/backend/internal/database"
	"sunflower-news/backend/internal/domain"
	"sunflower-news/backend/internal/mailer"
	"sunflower-news/backend/internal/repository"
	"sunflower-news/backend/internal/router"
)

// A local SMTP sink exercises the actual SMTP client without sending mail.
func resetMailSink(t *testing.T, reject bool) (int, <-chan string) {
	t.Helper()
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = listener.Close() })
	messages := make(chan string, 20)
	go func() {
		for {
			conn, err := listener.Accept()
			if err != nil {
				return
			}
			go func() {
				defer conn.Close()
				_ = conn.SetDeadline(time.Now().Add(10 * time.Second))
				reader := bufio.NewReader(conn)
				fmt.Fprint(conn, "220 localhost test SMTP\r\n")
				for {
					line, err := reader.ReadString('\n')
					if err != nil {
						return
					}
					switch {
					case strings.HasPrefix(line, "EHLO"), strings.HasPrefix(line, "HELO"):
						fmt.Fprint(conn, "250 localhost\r\n")
					case strings.HasPrefix(line, "MAIL"), strings.HasPrefix(line, "RCPT"):
						fmt.Fprint(conn, "250 OK\r\n")
					case strings.HasPrefix(line, "DATA"):
						fmt.Fprint(conn, "354 Send data\r\n")
						var message strings.Builder
						for {
							part, err := reader.ReadString('\n')
							if err != nil {
								return
							}
							if part == ".\r\n" {
								break
							}
							message.WriteString(part)
						}
						messages <- message.String()
						if reject {
							fmt.Fprint(conn, "550 Delivery rejected\r\n")
						} else {
							fmt.Fprint(conn, "250 Accepted\r\n")
						}
					case strings.HasPrefix(line, "QUIT"):
						fmt.Fprint(conn, "221 Bye\r\n")
						return
					default:
						fmt.Fprint(conn, "500 Unsupported\r\n")
					}
				}
			}()
		}
	}()
	return listener.Addr().(*net.TCPAddr).Port, messages
}

func TestPasswordRecoveryWithMySQL(t *testing.T) {
	dsn := os.Getenv("SUNFLOWER_TEST_DB_DSN")
	if dsn == "" {
		t.Skip("set SUNFLOWER_TEST_DB_DSN to an empty sunflower_refactor_test database")
	}
	parsed, err := mysql.ParseDSN(dsn)
	if err != nil || parsed.DBName != "sunflower_refactor_test" {
		t.Fatal("requires dedicated sunflower_refactor_test database")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 90*time.Second)
	defer cancel()
	db, err := database.Connect(ctx, dsn)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	if err := database.Migrate(ctx, db); err != nil {
		t.Fatal(err)
	}
	repo := repository.NewNewsRepository(db)
	port, messages := resetMailSink(t, false)
	cfg := config.Config{JWTSecret: "recovery-test-secret", UploadDir: t.TempDir(), FrontendURL: "https://news.example.test", SMTPHost: "127.0.0.1", SMTPPort: port, SMTPFrom: "WonderBuzz365 <news@example.test>", SMTPTLSMode: "none"}
	makeAPI := func(c config.Config) http.Handler {
		return router.New(c, db, repo, cache.NewMemoryCache(), cache.NewViewBuffer())
	}
	api := makeAPI(cfg)
	serial := 0
	request := func(handler http.Handler, path string, body any, want int) *httptest.ResponseRecorder {
		t.Helper()
		raw, _ := json.Marshal(body)
		req := httptest.NewRequest("POST", "/api/v1/auth/"+path, strings.NewReader(string(raw)))
		serial++
		req.RemoteAddr = "192.0.2." + strconv.Itoa(serial%250+1) + ":1234"
		res := httptest.NewRecorder()
		handler.ServeHTTP(res, req)
		if res.Code != want {
			t.Fatalf("%s: got %d, want %d: %s", path, res.Code, want, res.Body)
		}
		return res
	}
	current := "Recovery-current-123"
	initialHash, err := auth.HashPassword(current)
	if err != nil {
		t.Fatal(err)
	}
	create := func(name, role string) *domain.Author {
		t.Helper()
		user := &domain.Author{Name: name, Slug: name, Email: name + "@example.test", PasswordHash: initialHash, SystemRole: role}
		if err := repo.CreateUser(ctx, user); err != nil {
			t.Fatal(err)
		}
		return user
	}
	readToken := func() string {
		t.Helper()
		select {
		case message := <-messages:
			parts := regexp.MustCompile(`https://news\.example\.test/reset-password#token=([A-Za-z0-9_-]{43})`).FindStringSubmatch(message)
			if len(parts) != 2 || !strings.Contains(message, "30 minutes") {
				t.Fatal("reset email did not contain a valid, time-limited link")
			}
			return parts[1]
		case <-time.After(3 * time.Second):
			t.Fatal("reset email was not sent")
			return ""
		}
	}
	forgot := func(user *domain.Author) string {
		t.Helper()
		request(api, "forgot-password", map[string]string{"email": user.Email}, 200)
		return readToken()
	}
	reset := func(token, password string, want int) {
		request(api, "reset-password", map[string]string{"token": token, "password": password}, want)
	}
	valid := func(token string) bool {
		t.Helper()
		digest := sha256.Sum256([]byte(token))
		result, err := repo.ValidPasswordReset(ctx, digest[:])
		if err != nil {
			t.Fatal(err)
		}
		return result
	}
	generic := request(api, "forgot-password", map[string]string{"email": "missing@example.test"}, 200).Body.String()
	request(api, "forgot-password", map[string]string{"email": "invalid"}, 400)
	for _, role := range []string{"admin", "editor", "author", "reader"} {
		t.Run(role, func(t *testing.T) {
			user := create("recovery-"+role, role)
			response := request(api, "forgot-password", map[string]string{"email": strings.ToUpper(user.Email)}, 200)
			if response.Body.String() != generic || response.Header().Get("Cache-Control") != "no-store" {
				t.Fatal("reset request revealed account existence or allowed caching")
			}
			token := readToken()
			digest := sha256.Sum256([]byte(token))
			var stored []byte
			if err := db.GetContext(ctx, &stored, `SELECT token_hash FROM password_reset_tokens WHERE user_id = ?`, user.ID); err != nil || string(stored) != string(digest[:]) {
				t.Fatal("raw token must not be stored")
			}
			var lifetime bool
			if err := db.GetContext(ctx, &lifetime, `SELECT expires_at BETWEEN UTC_TIMESTAMP(6) + INTERVAL 29 MINUTE AND UTC_TIMESTAMP(6) + INTERVAL 31 MINUTE FROM password_reset_tokens WHERE user_id = ?`, user.ID); err != nil || !lifetime {
				t.Fatal("expected 30 minute lifetime")
			}
			request(api, "forgot-password", map[string]string{"email": user.Email}, 200)
			request(makeAPI(cfg), "forgot-password", map[string]string{"email": user.Email}, 200)
			select {
			case <-messages:
				t.Fatal("resend cooldown was bypassed")
			default:
			}
			reset("bad-token", "Recovery-updated-456", 400)
			reset(token, "short", 400)
			reset(token, strings.Repeat("界", 25), 400)
			if !valid(token) {
				t.Fatal("password validation consumed the link")
			}
			reset(token, "Recovery-updated-456", 200)
			reset(token, "Another-password-789", 400)
			request(api, "login", map[string]string{"email": user.Email, "password": current}, 401)
			request(api, "login", map[string]string{"email": user.Email, "password": "Recovery-updated-456"}, 200)
			updated, err := repo.GetUserByEmail(ctx, user.Email)
			if err != nil || updated.SessionVersion != 1 || !auth.CheckPassword(updated.PasswordHash, "Recovery-updated-456") {
				t.Fatal("reset did not update the password and revoke sessions")
			}
			oldToken, _ := auth.NewManager(cfg.JWTSecret, false).SignToken(user.ID, user.Email, user.Name, role, 0, time.Hour)
			req := httptest.NewRequest("GET", "/api/v1/auth/me", nil)
			req.AddCookie(&http.Cookie{Name: auth.CookieName, Value: oldToken})
			res := httptest.NewRecorder()
			api.ServeHTTP(res, req)
			if res.Code != 401 {
				t.Fatal("old session remains valid")
			}
		})
	}
	t.Run("expired replaced and invalidated links", func(t *testing.T) {
		user := create("recovery-expired", "reader")
		old := forgot(user)
		if _, err := db.ExecContext(ctx, `UPDATE password_reset_tokens SET expires_at = UTC_TIMESTAMP(6) - INTERVAL 1 SECOND, requested_at = UTC_TIMESTAMP(6) - INTERVAL 2 MINUTE WHERE user_id = ?`, user.ID); err != nil {
			t.Fatal(err)
		}
		reset(old, "Another-password-789", 400)
		api = makeAPI(cfg)
		replacement := forgot(user)
		if valid(old) || !valid(replacement) {
			t.Fatal("replacement must invalidate the previous link")
		}
		newHash, _ := auth.HashPassword("Changed-password-789")
		if err := repo.ChangePassword(ctx, user.ID, initialHash, newHash); err != nil {
			t.Fatal(err)
		}
		reset(replacement, "Another-password-789", 400)
	})
	t.Run("suspended and unconfigured mail", func(t *testing.T) {
		user := create("recovery-suspended", "reader")
		if _, err := db.ExecContext(ctx, `UPDATE users SET status = 'suspended' WHERE id = ?`, user.ID); err != nil {
			t.Fatal(err)
		}
		if request(api, "forgot-password", map[string]string{"email": user.Email}, 200).Body.String() != generic {
			t.Fatal("suspended account revealed")
		}
		select {
		case <-messages:
			t.Fatal("suspended account received mail")
		default:
		}
		missing := cfg
		missing.SMTPHost = ""
		request(makeAPI(missing), "forgot-password", map[string]string{"email": user.Email}, 503)
		insecure := cfg
		insecure.Env = "production"
		request(makeAPI(insecure), "forgot-password", map[string]string{"email": user.Email}, 503)
		insecure.SMTPTLSMode = "starttls"
		insecure.FrontendURL = "http://news.example.test"
		request(makeAPI(insecure), "forgot-password", map[string]string{"email": user.Email}, 503)
	})
	t.Run("link consumed once under concurrency", func(t *testing.T) {
		user := create("recovery-race", "reader")
		token := forgot(user)
		digest := sha256.Sum256([]byte(token))
		hash, _ := auth.HashPassword("Concurrent-reset-789")
		results := make(chan error, 2)
		for i := 0; i < 2; i++ {
			go func() { results <- repo.ResetPassword(ctx, digest[:], hash) }()
		}
		successes, invalid := 0, 0
		for i := 0; i < 2; i++ {
			err := <-results
			if err == nil {
				successes++
			} else if errors.Is(err, repository.ErrNotFound) {
				invalid++
			} else {
				t.Fatal(err)
			}
		}
		if successes != 1 || invalid != 1 {
			t.Fatal("reset link was consumed more than once")
		}
	})
	t.Run("SMTP rejection and required encryption", func(t *testing.T) {
		rejectedPort, rejected := resetMailSink(t, true)
		failure := cfg
		failure.SMTPPort = rejectedPort
		user := create("recovery-mail-failure", "reader")
		request(makeAPI(failure), "forgot-password", map[string]string{"email": user.Email}, 200)
		select {
		case <-rejected:
		case <-time.After(3 * time.Second):
			t.Fatal("SMTP delivery was not attempted")
		}
		for i := 0; i < 100; i++ {
			var count int
			if err := db.GetContext(ctx, &count, `SELECT COUNT(*) FROM password_reset_tokens WHERE user_id = ?`, user.ID); err != nil {
				t.Fatal(err)
			}
			if count == 0 {
				break
			}
			if i == 99 {
				t.Fatal("failed delivery retained reset token")
			}
			time.Sleep(10 * time.Millisecond)
		}
		sender := &mailer.SMTP{Host: "127.0.0.1", Port: port, From: cfg.SMTPFrom, TLSMode: "starttls"}
		if err := sender.SendPasswordReset(ctx, user.Email, "https://news.example.test/reset-password#token=test"); err == nil {
			t.Fatal("SMTP silently downgraded encryption")
		}
	})
	t.Run("IP request limit", func(t *testing.T) {
		limited := makeAPI(cfg)
		for i := 0; i < 21; i++ {
			raw, _ := json.Marshal(map[string]string{"email": fmt.Sprintf("missing-%d@example.test", i)})
			req := httptest.NewRequest("POST", "/api/v1/auth/forgot-password", strings.NewReader(string(raw)))
			req.RemoteAddr = "198.51.100.8:1234"
			res := httptest.NewRecorder()
			limited.ServeHTTP(res, req)
			want := 200
			if i == 20 {
				want = 429
			}
			if res.Code != want {
				t.Fatalf("request %d status %d, want %d", i, res.Code, want)
			}
		}
	})
}
