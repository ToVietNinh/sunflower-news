package config

import (
	"strings"
	"testing"
)

func TestLoadBuildsDSNFromMySQLVars(t *testing.T) {
	t.Setenv("DB_DSN", "")
	t.Setenv("MYSQL_USER", "testuser")
	t.Setenv("MYSQL_PASSWORD", "testpass")
	t.Setenv("MYSQL_HOST", "127.0.0.1")
	t.Setenv("MYSQL_HOST_PORT", "3308")
	t.Setenv("MYSQL_DATABASE", "testdb")

	cfg := Load()
	wantPrefix := "testuser:testpass@tcp(127.0.0.1:3308)/testdb?"
	if !strings.HasPrefix(cfg.DBDSN, wantPrefix) {
		t.Fatalf("DBDSN = %q, want prefix %q", cfg.DBDSN, wantPrefix)
	}
}

func TestLoadPrefersExplicitDBDSN(t *testing.T) {
	explicit := "custom:pw@tcp(mysql:3306)/sunflower_news?parseTime=True"
	t.Setenv("DB_DSN", explicit)

	cfg := Load()
	if cfg.DBDSN != explicit {
		t.Fatalf("DBDSN = %q, want %q", cfg.DBDSN, explicit)
	}
}
