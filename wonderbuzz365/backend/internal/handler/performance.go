package handler

import (
	"errors"
	"log/slog"
	"net/http"
	"time"

	"sunflower-news/backend/internal/analytics"
	"sunflower-news/backend/internal/performance"
	"sunflower-news/backend/internal/repository"
)

const (
	maxArticleTarget = 10_000
	maxViewTarget    = 1_000_000_000
	maxReportAge     = 36 // months
)

type PerformanceHandler struct {
	repo     *repository.NewsRepository
	traffic  *analytics.Client
	setupErr error
	location *time.Location
}

// NewPerformanceHandler accepts a nil client when Analytics reporting is off. setupErr
// reports invalid settings without stopping the rest of the CMS.
func NewPerformanceHandler(repo *repository.NewsRepository, traffic *analytics.Client, setupErr error, location *time.Location) *PerformanceHandler {
	return &PerformanceHandler{repo: repo, traffic: traffic, setupErr: setupErr, location: location}
}

type trafficStatus struct {
	Status     string     `json:"status"` // connected, not_configured or error
	Message    string     `json:"message,omitempty"`
	UpdatedAt  *time.Time `json:"updated_at,omitempty"`
	Incomplete bool       `json:"incomplete"`
	TimeZone   string     `json:"time_zone,omitempty"`
	// These let the CMS link to the matching report in Google Analytics.
	PropertyID string   `json:"property_id,omitempty"`
	Hosts      []string `json:"hosts,omitempty"`
	StartDate  string   `json:"start_date,omitempty"`
	EndDate    string   `json:"end_date,omitempty"`
}

func (h *PerformanceHandler) parseMonth(value string, now time.Time) (time.Time, bool) {
	current := time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, h.location)
	if value == "" {
		return current, true
	}
	month, err := time.ParseInLocation(performance.MonthLayout, value, h.location)
	if err != nil || month.After(current) || month.Before(current.AddDate(0, -maxReportAge, 0)) {
		return time.Time{}, false
	}
	return month, true
}

func (h *PerformanceHandler) GetReport(w http.ResponseWriter, r *http.Request) {
	now := time.Now().In(h.location)
	month, ok := h.parseMonth(r.URL.Query().Get("month"), now)
	if !ok {
		writeError(w, http.StatusBadRequest, "INVALID_MONTH", "Choose a month from the last three years")
		return
	}
	ctx := r.Context()
	members, err := h.repo.ListPerformanceMembers(ctx)
	if err == nil {
		var posts []performance.Post
		var targets []performance.Target
		if posts, err = h.repo.ListPerformancePosts(ctx); err == nil {
			if targets, err = h.repo.ListKPITargets(ctx, month.Format(performance.MonthLayout)); err == nil {
				report, status := h.loadTraffic(r, month, now)
				writeJSON(w, http.StatusOK, map[string]any{
					"month":         month.Format(performance.MonthLayout),
					"current_month": now.Format(performance.MonthLayout),
					"months":        performance.Months(month),
					"elapsed":       performance.Elapsed(month, now),
					"time_zone":     h.location.String(),
					"traffic":       status,
					"authors":       performance.Build(month, now, members, posts, targets, report),
				})
				return
			}
		}
	}
	slog.Error("load performance report", "error", err)
	writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to load team performance")
}

func (h *PerformanceHandler) loadTraffic(r *http.Request, month, now time.Time) (*analytics.Report, trafficStatus) {
	if h.setupErr != nil {
		return nil, trafficStatus{Status: "error", Message: "Google Analytics settings are invalid: " + h.setupErr.Error()}
	}
	if h.traffic == nil {
		return nil, trafficStatus{Status: "not_configured"}
	}
	end := month.AddDate(0, 1, -1)
	if end.After(now) {
		end = now
	}
	report, err := h.traffic.MonthlyPages(r.Context(), month.AddDate(0, 1-performance.HistoryMonths, 0), end)
	if err != nil {
		slog.Warn("load Google Analytics report", "error", err)
		message := "Google Analytics could not be reached. Try again shortly."
		if errors.Is(err, analytics.ErrAccessDenied) {
			message = "Google denied access. Enable the Google Analytics Data API and give the service account Viewer access to the property."
		}
		return nil, trafficStatus{Status: "error", Message: message}
	}
	return report, trafficStatus{
		Status: "connected", UpdatedAt: &report.FetchedAt, Incomplete: report.Incomplete, TimeZone: report.TimeZone,
		PropertyID: h.traffic.PropertyID(), Hosts: h.traffic.Hosts(),
		StartDate: month.Format(time.DateOnly), EndDate: end.Format(time.DateOnly),
	}
}

func (h *PerformanceHandler) SaveTargets(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Month         string   `json:"month"`
		UserIDs       []uint64 `json:"user_ids"`
		ArticleTarget *int64   `json:"article_target"`
		ViewTarget    *int64   `json:"view_target"`
	}
	if err := decodeJSON(r, &body); err != nil {
		writeError(w, http.StatusBadRequest, "INVALID_JSON", "Invalid JSON payload")
		return
	}
	month, ok := h.parseMonth(body.Month, time.Now().In(h.location))
	if !ok {
		writeError(w, http.StatusBadRequest, "INVALID_MONTH", "Choose a month from the last three years")
		return
	}
	if len(body.UserIDs) == 0 || len(body.UserIDs) > 1000 {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Choose at least one team member")
		return
	}
	if body.ArticleTarget == nil || *body.ArticleTarget < 0 || *body.ArticleTarget > maxArticleTarget ||
		body.ViewTarget == nil || *body.ViewTarget < 0 || *body.ViewTarget > maxViewTarget {
		writeError(w, http.StatusBadRequest, "VALIDATION_ERROR", "Targets must be whole numbers of zero or more")
		return
	}
	err := h.repo.SaveKPITargets(r.Context(), actorID(r), month.Format(performance.MonthLayout), body.UserIDs, *body.ArticleTarget, *body.ViewTarget)
	if errors.Is(err, repository.ErrNotFound) {
		writeError(w, http.StatusNotFound, "NOT_FOUND", "Team member not found")
		return
	}
	if err != nil {
		slog.Error("save KPI targets", "error", err)
		writeError(w, http.StatusInternalServerError, "INTERNAL_ERROR", "Failed to save targets")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"saved": true})
}
