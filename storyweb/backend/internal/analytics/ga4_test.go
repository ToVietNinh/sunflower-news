package analytics

import (
	"context"
	"crypto/rand"
	"crypto/rsa"
	"crypto/x509"
	"encoding/base64"
	"encoding/json"
	"encoding/pem"
	"errors"
	"io"
	"net/http"
	"net/url"
	"reflect"
	"strings"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

type roundTrip func(*http.Request) (*http.Response, error)

func (f roundTrip) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func reply(status int, body string) *http.Response {
	return &http.Response{StatusCode: status, Header: http.Header{}, Body: io.NopCloser(strings.NewReader(body))}
}

func testCredentials(t *testing.T) (string, *rsa.PrivateKey) {
	t.Helper()
	key, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		t.Fatal(err)
	}
	der, err := x509.MarshalPKCS8PrivateKey(key)
	if err != nil {
		t.Fatal(err)
	}
	raw, _ := json.Marshal(map[string]string{
		"client_email": "reports@example.test", "private_key_id": "key-1",
		"private_key": string(pem.EncodeToMemory(&pem.Block{Type: "PRIVATE KEY", Bytes: der})),
	})
	return base64.StdEncoding.EncodeToString(raw), key
}

func TestNewValidatesSettings(t *testing.T) {
	credentials, _ := testCredentials(t)
	if client, err := New("", "", "https://example.test"); client != nil || err != nil {
		t.Fatalf("unconfigured client = %v, %v", client, err)
	}
	for name, settings := range map[string][2]string{
		"measurement ID":      {"G-ABC123", credentials},
		"missing credentials": {"123", ""},
		"missing property":    {"", credentials},
		"not base64":          {"123", "{}"},
		"not a key file":      {"123", base64.StdEncoding.EncodeToString([]byte(`{"private_key":"top-secret"}`))},
		"bad key":             {"123", base64.StdEncoding.EncodeToString([]byte(`{"client_email":"a@example.test","private_key":"top-secret"}`))},
	} {
		if client, err := New(settings[0], settings[1], ""); client != nil || err == nil {
			t.Errorf("%s: expected an error", name)
		} else if strings.Contains(err.Error(), "top-secret") {
			t.Errorf("%s: error exposes credentials", name)
		}
	}
}

func TestMonthlyPages(t *testing.T) {
	credentials, key := testCredentials(t)
	client, err := New("123", credentials, "https://www.example.test")
	if err != nil {
		t.Fatal(err)
	}
	tokens, reports := 0, 0
	client.http.Transport = roundTrip(func(r *http.Request) (*http.Response, error) {
		body, _ := io.ReadAll(r.Body)
		if r.URL.String() == tokenURL {
			tokens++
			form, _ := url.ParseQuery(string(body))
			claims := jwt.MapClaims{}
			if _, err := jwt.ParseWithClaims(form.Get("assertion"), claims, func(*jwt.Token) (any, error) { return &key.PublicKey, nil }); err != nil {
				t.Errorf("invalid assertion: %v", err)
			}
			if claims["iss"] != "reports@example.test" || claims["scope"] != readonlyScope || claims["aud"] != tokenURL {
				t.Errorf("unexpected claims: %v", claims)
			}
			return reply(200, `{"access_token":"token-1","expires_in":3600}`), nil
		}
		if r.URL.String() != apiURL+"123:runReport" || r.Header.Get("Authorization") != "Bearer token-1" {
			t.Errorf("unexpected request %s", r.URL)
		}
		reports++
		var request struct {
			Offset          string
			DateRanges      []map[string]string
			DimensionFilter struct {
				Filter struct{ InListFilter struct{ Values []string } }
			}
		}
		if err := json.Unmarshal(body, &request); err != nil {
			t.Error(err)
		}
		if !reflect.DeepEqual(request.DateRanges, []map[string]string{{"startDate": "2026-11-01", "endDate": "2026-12-15"}}) {
			t.Errorf("unexpected dates: %v", request.DateRanges)
		}
		if !reflect.DeepEqual(request.DimensionFilter.Filter.InListFilter.Values, []string{"example.test", "www.example.test"}) {
			t.Errorf("unexpected hosts: %v", request.DimensionFilter)
		}
		if request.Offset == "0" {
			return reply(200, `{"rowCount":4,"metadata":{"timeZone":"Asia/Ho_Chi_Minh"},"rows":[
				{"dimensionValues":[{"value":"202611"},{"value":"/story"}],"metricValues":[{"value":"7"},{"value":"70"}]},
				{"dimensionValues":[{"value":"202612"},{"value":"/story"}],"metricValues":[{"value":"10"},{"value":"100.5"}]}]}`), nil
		}
		return reply(200, `{"rowCount":4,"metadata":{"timeZone":"Asia/Ho_Chi_Minh","dataLossFromOtherRow":true},"rows":[
			{"dimensionValues":[{"value":"202612"},{"value":"/story/"}],"metricValues":[{"value":"2"},{"value":"20"}]},
			{"dimensionValues":[{"value":"(other)"},{"value":"(other)"}],"metricValues":[{"value":"5"},{"value":"1"}]}]}`), nil
	})
	from, to := time.Date(2026, 11, 1, 0, 0, 0, 0, time.UTC), time.Date(2026, 12, 15, 0, 0, 0, 0, time.UTC)
	for i := 0; i < 2; i++ { // The second call uses the cache.
		report, err := client.MonthlyPages(context.Background(), from, to)
		if err != nil {
			t.Fatal(err)
		}
		if got := report.Months["2026-12"]["/story"]; got != (PageStats{12, 120.5}) {
			t.Fatalf("December stats = %+v", got)
		}
		if got := report.Months["2026-11"]["/story"].Views; got != 7 || !report.Incomplete || report.TimeZone != "Asia/Ho_Chi_Minh" {
			t.Fatalf("unexpected report: %+v", report)
		}
	}
	if tokens != 1 || reports != 2 {
		t.Fatalf("made %d token and %d report requests", tokens, reports)
	}
}

func TestMonthlyPagesReportsDeniedAccess(t *testing.T) {
	credentials, _ := testCredentials(t)
	client, err := New("123", credentials, "")
	if err != nil {
		t.Fatal(err)
	}
	client.http.Transport = roundTrip(func(r *http.Request) (*http.Response, error) {
		if r.URL.String() == tokenURL {
			return reply(200, `{"access_token":"token-1","expires_in":3600}`), nil
		}
		return reply(403, `{"error":{"status":"PERMISSION_DENIED"}}`), nil
	})
	if _, err := client.MonthlyPages(context.Background(), time.Now(), time.Now()); !errors.Is(err, ErrAccessDenied) {
		t.Fatalf("error = %v, want access denied", err)
	}
}
