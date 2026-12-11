package auth

import (
	"net/http"
	"net/http/httptest"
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
	token, err := mgr.SignToken(42, "admin@sunflowernews.com", "Elena Vance", "admin", 3, time.Hour)
	if err != nil {
		t.Fatalf("SignToken failed: %v", err)
	}
	claims, err := mgr.ParseToken(token)
	if err != nil {
		t.Fatalf("ParseToken failed: %v", err)
	}
	if claims.UserID != 42 || claims.SystemRole != "admin" || claims.SessionVersion != 3 {
		t.Fatalf("unexpected claims: %+v", claims)
	}
}

func TestRequireRolesUsesCurrentRole(t *testing.T) {
	mgr := NewManager("test-secret-key", false)
	token, err := mgr.SignToken(42, "staff@example.test", "Staff", "admin", 0, time.Hour)
	if err != nil {
		t.Fatal(err)
	}
	for _, role := range []string{"reader", "editor", "admin"} {
		t.Run(role, func(t *testing.T) {
			handler := mgr.RequireAuth(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				ctx := WithCurrentRole(r.Context(), role)
				RequireRoles("admin")(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
					w.WriteHeader(http.StatusNoContent)
				})).ServeHTTP(w, r.WithContext(ctx))
			}))
			request := httptest.NewRequest(http.MethodGet, "/", nil)
			request.Header.Set("Authorization", "Bearer "+token)
			recorder := httptest.NewRecorder()
			handler.ServeHTTP(recorder, request)
			expected := http.StatusForbidden
			if role == "admin" {
				expected = http.StatusNoContent
			}
			if recorder.Code != expected {
				t.Fatalf("status for role %q = %d, want %d", role, recorder.Code, expected)
			}
		})
	}
}
