package auth

import (
	"testing"
	"time"
)

func TestPasswordAndJWT(t *testing.T) {
	hash, err := HashPassword("Admin@12345")
	if err != nil {
		t.Fatalf("HashPassword failed: %v", err)
	}
	if !CheckPassword(hash, "Admin@12345") {
		t.Fatal("CheckPassword returned false for valid password")
	}
	if CheckPassword(hash, "wrong") {
		t.Fatal("CheckPassword returned true for invalid password")
	}

	mgr := NewManager("test-secret-key", false)
	token, err := mgr.SignToken(42, "admin@sunflowernews.com", "Elena Vance", "admin", time.Hour)
	if err != nil {
		t.Fatalf("SignToken failed: %v", err)
	}
	claims, err := mgr.ParseToken(token)
	if err != nil {
		t.Fatalf("ParseToken failed: %v", err)
	}
	if claims.UserID != 42 || claims.SystemRole != "admin" {
		t.Fatalf("unexpected claims: %+v", claims)
	}
}
