package router

import (
	"log/slog"
	"net/http"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
	"github.com/jmoiron/sqlx"

	"sunflower-news/backend/internal/analytics"
	"sunflower-news/backend/internal/auth"
	"sunflower-news/backend/internal/bench"
	"sunflower-news/backend/internal/cache"
	"sunflower-news/backend/internal/config"
	"sunflower-news/backend/internal/handler"
	"sunflower-news/backend/internal/mailer"
	"sunflower-news/backend/internal/repository"
)

func New(cfg config.Config, db *sqlx.DB, repo *repository.NewsRepository, memCache *cache.MemoryCache, viewBuf *cache.ViewBuffer) http.Handler {
	r := chi.NewRouter()

	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)
	r.Use(middleware.Compress(5))
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   cfg.CORSAllowedOrigins,
		AllowedMethods:   []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type", "X-CSRF-Token"},
		ExposedHeaders:   []string{"Link"},
		AllowCredentials: true,
		MaxAge:           300,
	}))

	benchTimeout := time.Duration(cfg.BenchTimeoutSeconds) * time.Second
	if benchTimeout <= 0 {
		benchTimeout = 180 * time.Second
	}
	evaluator := bench.NewEvaluator(cfg.BenchAPIURL, cfg.BenchAPIKey, cfg.BenchModel, cfg.BenchPassThreshold, benchTimeout)

	authMgr := auth.NewManager(cfg.JWTSecret, cfg.Env == "production")
	pubH := handler.NewPublicHandler(db, repo, memCache, viewBuf)
	authH := handler.NewAuthHandler(repo, authMgr, memCache)
	sender := &mailer.SMTP{Host: cfg.SMTPHost, Port: cfg.SMTPPort, Username: cfg.SMTPUsername, Password: cfg.SMTPPassword, From: cfg.SMTPFrom, TLSMode: cfg.SMTPTLSMode}
	// Plain SMTP is only available for local development mail capture.
	if cfg.Env == "production" && cfg.SMTPTLSMode == "none" {
		sender.Host = ""
	}
	if cfg.Env == "production" && !strings.HasPrefix(cfg.FrontendURL, "https://") {
		cfg.FrontendURL = ""
	}
	authH.ConfigureAccountEmail(sender, cfg.FrontendURL)
	adminH := handler.NewAdminHandler(repo, memCache, cfg.UploadDir, cfg.PublicURL, evaluator)

	traffic, trafficErr := analytics.New(cfg.GAPropertyID, cfg.GACredentials, cfg.SiteURL)
	if trafficErr != nil {
		slog.Error("Google Analytics reporting is disabled", "error", trafficErr)
	}
	reportLocation, err := time.LoadLocation(cfg.AnalyticsTimezone)
	if err != nil {
		slog.Error("unknown ANALYTICS_TIMEZONE, using UTC", "error", err)
		reportLocation = time.UTC
	}
	performanceH := handler.NewPerformanceHandler(repo, traffic, trafficErr, reportLocation)

	// Health check
	r.Get("/health", pubH.Health)

	// Static uploads serving
	fileServer(r, "/uploads", http.Dir(cfg.UploadDir))

	// REST API v1
	r.Route("/api/v1", func(r chi.Router) {
		// Public editorial routes
		r.Get("/home", pubH.GetHome)
		r.Get("/navigation", pubH.GetNavigation)
		r.Get("/sitemap", pubH.GetSitemapURLs)
		r.Get("/posts", pubH.ListPosts)
		r.Post("/posts/lookup", pubH.LookupPosts)
		r.Get("/posts/{slug}", pubH.GetPostBySlug)
		r.Post("/posts/{slug}/view", pubH.RecordPostView)
		r.Get("/categories", pubH.ListCategories)
		r.Get("/categories/{slug}", pubH.GetCategoryBySlug)
		r.Get("/search", pubH.Search)
		r.Get("/authors", pubH.ListTopAuthors)
		r.Get("/authors/{slug}", pubH.GetAuthorBySlug)
		r.Get("/tags/{slug}", pubH.GetTagBySlug)
		r.Get("/pages/{slug}", pubH.GetStaticPage)
		r.Get("/ads", pubH.ListActiveAdSlots)
		r.Post("/newsletter/subscribe", pubH.SubscribeNewsletter)
		r.Post("/contact", pubH.SubmitContact)

		// Auth routes
		r.Post("/auth/register", authH.Register)
		r.Post("/auth/verify-email", authH.VerifyEmail)
		r.Post("/auth/login", authH.Login)
		r.Post("/auth/forgot-password", authH.ForgotPassword)
		r.Post("/auth/reset-password", authH.ResetPassword)
		r.Post("/auth/logout", authH.Logout)

		// Authenticated reader routes
		r.Group(func(r chi.Router) {
			r.Use(authMgr.RequireAuth)
			r.Use(authH.RequireActiveAccount)
			r.Get("/auth/me", authH.Me)
			r.Put("/auth/password", authH.ChangePassword)
			r.Get("/bookmarks", authH.ListBookmarks)
			r.Get("/bookmarks/articles", authH.ListBookmarkedArticles)
			r.Delete("/bookmarks", authH.ClearBookmarks)
			r.Put("/bookmarks/{postId}", authH.SetBookmark)
			r.Post("/bookmarks/{postId}/toggle", authH.ToggleBookmark)
			r.Post("/bookmarks/sync", authH.SyncBookmarks)
		})

		// Admin CMS routes (admin, editor, author)
		r.Route("/admin", func(r chi.Router) {
			r.Use(authMgr.RequireAuth)
			r.Use(authH.RequireActiveAccount)
			r.Use(auth.RequireRoles("admin", "editor", "author"))

			r.Get("/stats", adminH.GetStats)

			r.Get("/posts", adminH.ListPosts)
			r.Post("/posts", adminH.CreatePost)
			r.With(middleware.Timeout(benchTimeout)).Post("/posts/evaluate", adminH.EvaluatePost)
			r.Post("/posts/preview", adminH.PreviewPost)
			r.Get("/posts/{id}", adminH.GetPost)
			r.Put("/posts/{id}", adminH.UpdatePost)
			r.Delete("/posts/{id}", adminH.DeletePost)

			r.Post("/media/upload", adminH.UploadMedia)
			r.Get("/post-authors", adminH.ListPostAuthors)

			r.Get("/categories", adminH.ListCategories)
			r.Post("/categories", adminH.CreateCategory)
			r.Put("/categories/{id}", adminH.UpdateCategory)
			r.With(auth.RequireRoles("admin", "editor")).Delete("/categories/{id}", adminH.DeleteCategory)

			r.Get("/ads", adminH.ListAdSlots)
			r.Put("/ads/{slotId}", adminH.UpdateAdSlot)

			r.Get("/subscribers", adminH.ListSubscribers)
			r.Post("/subscribers", adminH.AddSubscriber)
			r.Patch("/subscribers/{id}/toggle", adminH.ToggleSubscriber)
			r.Delete("/subscribers/{id}", adminH.DeleteSubscriber)

			r.Get("/pages", adminH.ListStaticPages)
			r.Put("/pages/{slug}", adminH.UpsertStaticPage)

			r.Get("/contacts", adminH.ListContacts)

			r.Get("/performance", performanceH.GetReport)
			r.Get("/users", adminH.ListUsers)
			r.Get("/audit-log", adminH.ListAuditLog)
			// The handler lets everyone except admins edit only their own profile.
			r.Patch("/users/{id}/profile", adminH.UpdateUserProfile)

			// Authors share these with admins, though CreateUser limits the roles they can give.
			r.Group(func(r chi.Router) {
				r.Use(auth.RequireRoles("admin", "author"))
				r.Post("/users", adminH.CreateUser)
				r.Put("/performance/targets", performanceH.SaveTargets)
			})

			// Only admins change or remove existing accounts.
			r.Group(func(r chi.Router) {
				r.Use(auth.RequireRoles("admin"))
				r.Put("/users/{id}", adminH.UpdateUser)
				r.Patch("/users/{id}/role", adminH.UpdateUserRole)
				r.Delete("/users/{id}", adminH.DeleteUser)
			})
		})
	})

	return r
}

func fileServer(r chi.Router, path string, root http.FileSystem) {
	if strings.ContainsAny(path, "{}*") {
		panic("FileServer does not permit URL parameters")
	}
	if path != "/" && path[len(path)-1] != '/' {
		r.Get(path, http.RedirectHandler(path+"/", http.StatusMovedPermanently).ServeHTTP)
		path += "/"
	}
	path += "*"
	r.Get(path, func(w http.ResponseWriter, r *http.Request) {
		rctx := chi.RouteContext(r.Context())
		pathPrefix := strings.TrimSuffix(rctx.RoutePattern(), "/*")
		fs := http.StripPrefix(pathPrefix, http.FileServer(root))
		fs.ServeHTTP(w, r)
	})
}
