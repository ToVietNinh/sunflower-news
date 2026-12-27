package performance

import (
	"testing"
	"time"

	"sunflower-news/backend/internal/analytics"
)

func TestBuild(t *testing.T) {
	zone := time.FixedZone("ICT", 7*3600)
	month := time.Date(2026, 12, 1, 0, 0, 0, 0, zone)
	now := time.Date(2026, 12, 16, 12, 0, 0, 0, zone) // Half of December.
	members := []Member{
		{ID: 1, Name: "Writer", SystemRole: "author", Status: "active"},
		{ID: 2, Name: "Quiet", SystemRole: "editor", Status: "active"},
		{ID: 3, Name: "Former", SystemRole: "reader", Status: "active"},
		{ID: 4, Name: "Suspended", SystemRole: "author", Status: "suspended"},
	}
	posts := []Post{
		// 18:00 UTC on 30 November is already December in the reporting time zone.
		{ID: 10, AuthorID: 1, Slug: "edge", Status: "published", PublishedAt: time.Date(2026, 11, 30, 18, 0, 0, 0, time.UTC)},
		{ID: 11, AuthorID: 1, Slug: "older", Status: "published", PublishedAt: time.Date(2026, 10, 5, 0, 0, 0, 0, time.UTC)},
		{ID: 12, AuthorID: 1, Slug: "draft", Status: "draft", PublishedAt: now},
		{ID: 13, AuthorID: 1, Slug: "later", Status: "scheduled", PublishedAt: now},
		{ID: 14, AuthorID: 3, Slug: "former", Status: "published", PublishedAt: now},
		{ID: 15, AuthorID: 4, Slug: "gone", Status: "published", PublishedAt: month.AddDate(-1, 0, 0)},
	}
	traffic := &analytics.Report{Months: map[string]map[string]analytics.PageStats{
		"2026-11": {"/older": {Views: 50, EngagementSeconds: 999}},
		"2026-12": {"/edge": {Views: 30, EngagementSeconds: 600}, "/older": {Views: 70, EngagementSeconds: 400}, "/unrelated": {Views: 900}},
	}}
	results := Build(month, now, members, posts, []Target{{UserID: 1, Articles: 1, Views: 150}}, traffic)
	if len(results) != 3 || results[0].Name != "Writer" || results[1].Name != "Quiet" || results[2].Name != "Former" {
		t.Fatalf("unexpected members: %+v", results)
	}
	writer := results[0]
	if writer.Articles != 1 || writer.TotalPublished != 2 || writer.Drafts != 1 || writer.Scheduled != 1 {
		t.Errorf("unexpected article counts: %+v", writer)
	}
	if *writer.Views != 100 || *writer.NewArticleViews != 30 || *writer.EngagementSeconds != 10 {
		t.Errorf("unexpected traffic: %d, %d, %v", *writer.Views, *writer.NewArticleViews, *writer.EngagementSeconds)
	}
	if h := writer.History; len(h) != 6 || h[0].Month != "2026-07" || h[3].Articles != 1 || *h[4].Views != 50 || h[4].Articles != 0 || *h[5].Views != 100 {
		t.Errorf("unexpected history: %+v", h)
	}
	if v := writer.ViewedArticles; len(v) != 2 || v[0].Slug != "older" || v[0].New || !v[1].New {
		t.Errorf("unexpected viewed articles: %+v", v)
	}
	if writer.KPIStatus != StatusOnTrack || results[1].KPIStatus != StatusNone {
		t.Errorf("statuses = %s, %s", writer.KPIStatus, results[1].KPIStatus)
	}

	offline := Build(month, now, members, posts, nil, nil)
	if offline[0].Views != nil || offline[0].History[5].Views != nil || offline[0].Articles != 1 {
		t.Errorf("missing traffic must stay unknown: %+v", offline[0])
	}
}

func TestKPIStatus(t *testing.T) {
	views := func(n int64) *int64 { return &n }
	for name, tc := range map[string]struct {
		articles, articleTarget int64
		views                   *int64
		viewTarget              int64
		elapsed                 float64
		want                    string
	}{
		"no target":                       {5, 0, views(10), 0, 0.5, StatusNone},
		"both met":                        {4, 4, views(100), 100, 0.5, StatusAchieved},
		"article only":                    {4, 4, nil, 0, 0.5, StatusAchieved},
		"on pace":                         {2, 4, views(50), 100, 0.5, StatusOnTrack},
		"first article is not due yet":    {0, 4, views(0), 0, 0.2, StatusOnTrack},
		"one of two behind":               {4, 4, views(10), 100, 0.5, StatusBehind},
		"month ended":                     {3, 4, views(100), 100, 1, StatusMissed},
		"month ended and met":             {4, 4, views(100), 100, 1, StatusAchieved},
		"traffic unknown":                 {4, 4, nil, 100, 0.5, StatusPending},
		"traffic unknown, articles short": {0, 4, nil, 100, 0.9, StatusBehind},
		"traffic unknown, month missed":   {0, 4, nil, 100, 1, StatusMissed},
	} {
		got := kpiStatus(AuthorResult{Articles: tc.articles, ArticleTarget: tc.articleTarget, Views: tc.views, ViewTarget: tc.viewTarget}, tc.elapsed)
		if got != tc.want {
			t.Errorf("%s: got %s, want %s", name, got, tc.want)
		}
	}
}
