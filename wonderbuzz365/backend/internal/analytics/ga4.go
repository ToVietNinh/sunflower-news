// Package analytics reads article traffic from the Google Analytics 4 Data API.
package analytics

import (
	"bytes"
	"context"
	"crypto/rsa"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

const (
	tokenURL      = "https://oauth2.googleapis.com/token"
	apiURL        = "https://analyticsdata.googleapis.com/v1beta/properties/"
	readonlyScope = "https://www.googleapis.com/auth/analytics.readonly"
	cacheTTL      = 15 * time.Minute
	rowsPerPage   = 250_000
	maxPages      = 8
)

var (
	// ErrAccessDenied means Google recognised the request but refused the property.
	ErrAccessDenied = errors.New("google analytics denied access")
	propertyPattern = regexp.MustCompile(`^[0-9]+$`)
)

// PageStats holds additive metrics for one page in one month.
type PageStats struct {
	Views             int64
	EngagementSeconds float64
}

// Report groups page stats by month (YYYY-MM) and then by page path.
type Report struct {
	Months    map[string]map[string]PageStats
	TimeZone  string
	FetchedAt time.Time
	// Incomplete is set when Google grouped, sampled or withheld some rows.
	Incomplete bool
}

type cachedReport struct {
	report    *Report
	expiresAt time.Time
}

type Client struct {
	propertyID string
	email      string
	keyID      string
	key        *rsa.PrivateKey
	hosts      []string
	http       *http.Client

	mu           sync.Mutex
	token        string
	tokenExpires time.Time
	reports      map[string]cachedReport
}

// New returns nil without an error when Analytics reporting is not configured.
// credentials is a base64-encoded service account key file. Traffic is limited to
// the host in siteURL so local and preview visits do not count.
func New(propertyID, credentials, siteURL string) (*Client, error) {
	if propertyID == "" && credentials == "" {
		return nil, nil
	}
	if !propertyPattern.MatchString(propertyID) {
		return nil, errors.New("GA_PROPERTY_ID must be the numeric property ID, not the G- measurement ID")
	}
	if credentials == "" {
		return nil, errors.New("GA_CREDENTIALS_BASE64 is required with GA_PROPERTY_ID")
	}
	raw, err := base64.StdEncoding.DecodeString(credentials)
	if err != nil {
		return nil, errors.New("GA_CREDENTIALS_BASE64 is not valid base64")
	}
	var account struct {
		Email string `json:"client_email"`
		KeyID string `json:"private_key_id"`
		Key   string `json:"private_key"`
	}
	// The key file is secret, so parse errors never include its content.
	if json.Unmarshal(raw, &account) != nil || account.Email == "" {
		return nil, errors.New("GA_CREDENTIALS_BASE64 is not a service account key file")
	}
	key, err := jwt.ParseRSAPrivateKeyFromPEM([]byte(account.Key))
	if err != nil {
		return nil, errors.New("GA_CREDENTIALS_BASE64 has no usable private key")
	}
	client := &Client{
		propertyID: propertyID, email: account.Email, keyID: account.KeyID, key: key,
		http: &http.Client{Timeout: 20 * time.Second}, reports: make(map[string]cachedReport),
	}
	if site, err := url.Parse(siteURL); err == nil && site.Hostname() != "" {
		host := strings.TrimPrefix(strings.ToLower(site.Hostname()), "www.")
		client.hosts = []string{host, "www." + host}
	}
	return client, nil
}

// PropertyID and Hosts describe what the figures cover, so the same report can be
// opened in Google Analytics.
func (c *Client) PropertyID() string { return c.propertyID }

func (c *Client) Hosts() []string { return c.hosts }

// MonthlyPages returns traffic per page and month for an inclusive date range.
func (c *Client) MonthlyPages(ctx context.Context, from, to time.Time) (*Report, error) {
	// Holding the lock while fetching lets simultaneous visitors share one API call.
	c.mu.Lock()
	defer c.mu.Unlock()
	start, end := from.Format("2006-01-02"), to.Format("2006-01-02")
	now := time.Now()
	for key, cached := range c.reports {
		if now.After(cached.expiresAt) {
			delete(c.reports, key)
		}
	}
	if cached, ok := c.reports[start+end]; ok {
		return cached.report, nil
	}

	report := &Report{Months: make(map[string]map[string]PageStats), FetchedAt: now}
	for offset, page := 0, 0; ; page++ {
		if page == maxPages {
			report.Incomplete = true
			break
		}
		response, err := c.runReport(ctx, start, end, offset)
		if err != nil {
			return nil, err
		}
		if err := response.addTo(report); err != nil {
			return nil, err
		}
		offset += len(response.Rows)
		if len(response.Rows) == 0 || offset >= response.RowCount {
			break
		}
	}
	c.reports[start+end] = cachedReport{report, now.Add(cacheTTL)}
	return report, nil
}

type reportResponse struct {
	Rows []struct {
		Dimensions []struct{ Value string } `json:"dimensionValues"`
		Metrics    []struct{ Value string } `json:"metricValues"`
	} `json:"rows"`
	RowCount int `json:"rowCount"`
	Metadata struct {
		TimeZone     string            `json:"timeZone"`
		OtherRow     bool              `json:"dataLossFromOtherRow"`
		Thresholding bool              `json:"subjectToThresholding"`
		Sampling     []json.RawMessage `json:"samplingMetadatas"`
		Truncation   []json.RawMessage `json:"dataTruncationReasons"`
	} `json:"metadata"`
}

func (r *reportResponse) addTo(report *Report) error {
	report.TimeZone = r.Metadata.TimeZone
	if r.Metadata.OtherRow || r.Metadata.Thresholding || len(r.Metadata.Sampling) > 0 || len(r.Metadata.Truncation) > 0 {
		report.Incomplete = true
	}
	for _, row := range r.Rows {
		if len(row.Dimensions) != 2 || len(row.Metrics) != 2 {
			return errors.New("google analytics returned an unexpected row")
		}
		yearMonth := row.Dimensions[0].Value
		if len(yearMonth) != 6 {
			continue // Reserved values such as "(other)" have no month.
		}
		views, err := strconv.ParseInt(row.Metrics[0].Value, 10, 64)
		if err != nil {
			return errors.New("google analytics returned an invalid view count")
		}
		seconds, err := strconv.ParseFloat(row.Metrics[1].Value, 64)
		if err != nil {
			return errors.New("google analytics returned an invalid engagement time")
		}
		month := yearMonth[:4] + "-" + yearMonth[4:]
		if report.Months[month] == nil {
			report.Months[month] = make(map[string]PageStats)
		}
		path := normalizePath(row.Dimensions[1].Value)
		stats := report.Months[month][path]
		stats.Views += views
		stats.EngagementSeconds += seconds
		report.Months[month][path] = stats
	}
	return nil
}

func normalizePath(path string) string {
	if decoded, err := url.PathUnescape(path); err == nil {
		path = decoded
	}
	if len(path) > 1 {
		path = strings.TrimRight(path, "/")
	}
	return path
}

func (c *Client) runReport(ctx context.Context, start, end string, offset int) (*reportResponse, error) {
	token, err := c.accessToken(ctx)
	if err != nil {
		return nil, err
	}
	type name struct {
		Name string `json:"name"`
	}
	body := map[string]any{
		"dateRanges": []map[string]string{{"startDate": start, "endDate": end}},
		"dimensions": []name{{"yearMonth"}, {"pagePath"}},
		"metrics":    []name{{"screenPageViews"}, {"userEngagementDuration"}},
		// A fixed order keeps rows stable while paging.
		"orderBys": []map[string]any{
			{"dimension": map[string]string{"dimensionName": "yearMonth"}},
			{"dimension": map[string]string{"dimensionName": "pagePath"}},
		},
		"limit": strconv.Itoa(rowsPerPage), "offset": strconv.Itoa(offset),
	}
	if len(c.hosts) > 0 {
		body["dimensionFilter"] = map[string]any{"filter": map[string]any{
			"fieldName": "hostName", "inListFilter": map[string]any{"values": c.hosts},
		}}
	}
	payload, err := json.Marshal(body)
	if err != nil {
		return nil, err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, apiURL+c.propertyID+":runReport", bytes.NewReader(payload))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")
	var response reportResponse
	if err := c.do(req, &response); err != nil {
		return nil, fmt.Errorf("run analytics report: %w", err)
	}
	return &response, nil
}

func (c *Client) accessToken(ctx context.Context) (string, error) {
	now := time.Now()
	if c.token != "" && now.Before(c.tokenExpires) {
		return c.token, nil
	}
	assertion := jwt.NewWithClaims(jwt.SigningMethodRS256, jwt.MapClaims{
		"iss": c.email, "scope": readonlyScope, "aud": tokenURL,
		"iat": now.Unix(), "exp": now.Add(time.Hour).Unix(),
	})
	if c.keyID != "" {
		assertion.Header["kid"] = c.keyID
	}
	signed, err := assertion.SignedString(c.key)
	if err != nil {
		return "", errors.New("sign google service account assertion")
	}
	form := url.Values{"grant_type": {"urn:ietf:params:oauth:grant-type:jwt-bearer"}, "assertion": {signed}}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, tokenURL, strings.NewReader(form.Encode()))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	var response struct {
		AccessToken string `json:"access_token"`
		ExpiresIn   int    `json:"expires_in"`
	}
	if err := c.do(req, &response); err != nil {
		return "", fmt.Errorf("sign in to google: %w", err)
	}
	if response.AccessToken == "" {
		return "", errors.New("google returned no access token")
	}
	c.token = response.AccessToken
	c.tokenExpires = now.Add(time.Duration(response.ExpiresIn)*time.Second - time.Minute)
	return c.token, nil
}

func (c *Client) do(req *http.Request, target any) error {
	res, err := c.http.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		detail, _ := io.ReadAll(io.LimitReader(res.Body, 1024))
		if res.StatusCode == http.StatusUnauthorized {
			c.token = ""
		}
		if res.StatusCode == http.StatusForbidden {
			return fmt.Errorf("%w: %s", ErrAccessDenied, detail)
		}
		return fmt.Errorf("google returned status %d: %s", res.StatusCode, detail)
	}
	return json.NewDecoder(res.Body).Decode(target)
}
