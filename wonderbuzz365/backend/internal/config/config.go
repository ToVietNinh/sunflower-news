package config

import (
	"bufio"
	"fmt"
	"os"
	"strconv"
	"strings"
)

type Config struct {
	Port                string
	Env                 string
	PublicURL           string
	CORSAllowedOrigins  []string
	DBDSN               string
	JWTSecret           string
	AutoMigrate         bool
	AutoSeed            bool
	UploadDir           string
	BenchAPIURL         string
	BenchAPIKey         string
	BenchModel          string
	BenchPassThreshold  float64
	BenchTimeoutSeconds int
	FrontendURL         string
	SMTPHost            string
	SMTPPort            int
	SMTPUsername        string
	SMTPPassword        string
	SMTPFrom            string
	SMTPTLSMode         string
	SiteURL             string
	GAPropertyID        string
	GACredentials       string
	AnalyticsTimezone   string
}

// Load reads environment variables, loading backend/.env first and falling back to ../../.env (repository root).
func Load() Config {
	loadDotEnv(".env")
	loadDotEnv("../../.env")

	originsRaw := getEnv("CORS_ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
	var origins []string
	for _, o := range strings.Split(originsRaw, ",") {
		if trimmed := strings.TrimSpace(o); trimmed != "" {
			origins = append(origins, trimmed)
		}
	}

	defaultDSN := fmt.Sprintf(
		"%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=True&loc=Local&multiStatements=true",
		getEnv("MYSQL_USER", "sunflower"),
		getEnv("MYSQL_PASSWORD", "sunflower123"),
		getEnv("MYSQL_HOST", "127.0.0.1"),
		getEnv("MYSQL_HOST_PORT", "3307"),
		getEnv("MYSQL_DATABASE", "sunflower_news"),
	)

	return Config{
		Port:                getEnv("APP_PORT", "8080"),
		Env:                 getEnv("APP_ENV", "development"),
		PublicURL:           strings.TrimRight(getEnv("APP_PUBLIC_URL", "http://localhost:8080"), "/"),
		CORSAllowedOrigins:  origins,
		DBDSN:               getEnv("DB_DSN", defaultDSN),
		JWTSecret:           getEnv("JWT_SECRET", "sunflower-news-dev-secret-change-in-production"),
		AutoMigrate:         strings.EqualFold(getEnv("AUTO_MIGRATE", "true"), "true"),
		AutoSeed:            strings.EqualFold(getEnv("AUTO_SEED", "true"), "true"),
		UploadDir:           getEnv("UPLOAD_DIR", "./uploads"),
		BenchAPIURL:         getEnv("BENCH_API_URL", "http://127.0.0.1:11434/v1/chat/completions"),
		BenchAPIKey:         getEnv("BENCH_API_KEY", "ollama"),
		BenchModel:          getEnv("BENCH_MODEL", "qwen3:4b"),
		BenchPassThreshold:  getEnvFloat("BENCH_PASS_THRESHOLD", 90.0),
		BenchTimeoutSeconds: getEnvInt("BENCH_TIMEOUT_SECONDS", 180),
		FrontendURL:         getEnv("FRONTEND_URL", "http://localhost:3000"),
		SMTPHost:            getEnv("SMTP_HOST", ""),
		SMTPPort:            getEnvInt("SMTP_PORT", 587),
		SMTPUsername:        getEnv("SMTP_USERNAME", ""),
		SMTPPassword:        getEnv("SMTP_PASSWORD", ""),
		SMTPFrom:            getEnv("SMTP_FROM", ""),
		SMTPTLSMode:         strings.ToLower(getEnv("SMTP_TLS_MODE", "starttls")),
		SiteURL:             getEnv("SITE_URL", "https://wonderbuzz365.com"),
		GAPropertyID:        getEnv("GA_PROPERTY_ID", ""),
		GACredentials:       getEnv("GA_CREDENTIALS_BASE64", ""),
		AnalyticsTimezone:   getEnv("ANALYTICS_TIMEZONE", "Asia/Ho_Chi_Minh"),
	}
}

func getEnvInt(key string, fallback int) int {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		if n, err := strconv.Atoi(v); err == nil && n > 0 {
			return n
		}
	}
	return fallback
}

func getEnvFloat(key string, fallback float64) float64 {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		if f, err := strconv.ParseFloat(v, 64); err == nil && f > 0 {
			return f
		}
	}
	return fallback
}

func getEnv(key, fallback string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return fallback
}

func loadDotEnv(path string) {
	f, err := os.Open(path)
	if err != nil {
		return
	}
	defer f.Close()

	sc := bufio.NewScanner(f)
	for sc.Scan() {
		line := strings.TrimSpace(sc.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		idx := strings.IndexByte(line, '=')
		if idx <= 0 {
			continue
		}
		k := strings.TrimSpace(line[:idx])
		v := strings.Trim(strings.TrimSpace(line[idx+1:]), `"'`)
		if _, exists := os.LookupEnv(k); !exists {
			_ = os.Setenv(k, v)
		}
	}
}
