// Package performance combines published articles, traffic and monthly targets per author.
package performance

import (
	"math"
	"sort"
	"time"

	"sunflower-news/backend/internal/analytics"
)

const (
	MonthLayout   = "2006-01"
	HistoryMonths = 6
)

const (
	StatusNone     = "none"     // No target is set.
	StatusAchieved = "achieved" // Every target is met.
	StatusOnTrack  = "on_track" // The month is running and results keep pace with it.
	StatusBehind   = "behind"   // The month is running and results trail the pace.
	StatusMissed   = "missed"   // The month ended below a target.
	StatusPending  = "pending"  // A view target cannot be checked without traffic data.
)

type Member struct {
	ID         uint64 `db:"id"`
	Name       string `db:"name"`
	Slug       string `db:"slug"`
	AvatarURL  string `db:"avatar_url"`
	Role       string `db:"newsroom_role"`
	SystemRole string `db:"system_role"`
	Status     string `db:"status"`
}

type Post struct {
	ID          uint64    `db:"id"`
	AuthorID    uint64    `db:"author_id"`
	Title       string    `db:"title"`
	Slug        string    `db:"slug"`
	Status      string    `db:"status"`
	PublishedAt time.Time `db:"published_at"`
}

type Target struct {
	UserID   uint64 `db:"user_id"`
	Articles int64  `db:"article_target"`
	Views    int64  `db:"view_target"`
}

type MonthResult struct {
	Month    string `json:"month"`
	Articles int64  `json:"articles"`
	// Views is null when traffic data is unavailable, which differs from zero views.
	Views *int64 `json:"views"`
}

type ArticleResult struct {
	ID    uint64 `json:"id"`
	Title string `json:"title"`
	Slug  string `json:"slug"`
	Views int64  `json:"views"`
	// New marks an article published in the selected month.
	New bool `json:"new"`
}

type AuthorResult struct {
	ID                uint64        `json:"id"`
	Name              string        `json:"name"`
	Slug              string        `json:"slug"`
	AvatarURL         string        `json:"avatar_url"`
	Role              string        `json:"role"`
	SystemRole        string        `json:"system_role"`
	Articles          int64         `json:"articles"`
	Views             *int64        `json:"views"`
	NewArticleViews   *int64        `json:"new_article_views"`
	EngagementSeconds *float64      `json:"engagement_seconds_per_view"`
	TotalPublished    int64         `json:"total_published"`
	Drafts            int64         `json:"drafts"`
	Scheduled         int64         `json:"scheduled"`
	ArticleTarget     int64         `json:"article_target"`
	ViewTarget        int64         `json:"view_target"`
	KPIStatus         string        `json:"kpi_status"`
	History           []MonthResult `json:"history"`
	// ViewedArticles lists every article behind Views, most viewed first.
	ViewedArticles []ArticleResult `json:"viewed_articles"`
}

// Months lists the history window, oldest first, ending with the selected month.
func Months(month time.Time) []string {
	months := make([]string, HistoryMonths)
	for i := range months {
		months[i] = month.AddDate(0, i-HistoryMonths+1, 0).Format(MonthLayout)
	}
	return months
}

// Elapsed returns how much of the month starting at month has passed, from 0 to 1.
func Elapsed(month, now time.Time) float64 {
	end := month.AddDate(0, 1, 0)
	return math.Max(0, math.Min(1, float64(now.Sub(month))/float64(end.Sub(month))))
}

// Build computes results for the month starting at month, in month's time zone.
// traffic may be nil when Google Analytics is unavailable.
func Build(month, now time.Time, members []Member, posts []Post, targets []Target, traffic *analytics.Report) []AuthorResult {
	months := Months(month)
	selected := months[len(months)-1]
	elapsed := Elapsed(month, now)
	monthIndex := make(map[string]int, len(months))
	for i, name := range months {
		monthIndex[name] = i
	}
	targetByUser := make(map[uint64]Target, len(targets))
	for _, target := range targets {
		targetByUser[target.UserID] = target
	}
	postsByAuthor := make(map[uint64][]Post)
	for _, post := range posts {
		postsByAuthor[post.AuthorID] = append(postsByAuthor[post.AuthorID], post)
	}

	results := make([]AuthorResult, 0, len(members))
	for _, member := range members {
		target := targetByUser[member.ID]
		result := AuthorResult{
			ID: member.ID, Name: member.Name, Slug: member.Slug, AvatarURL: member.AvatarURL,
			Role: member.Role, SystemRole: member.SystemRole,
			ArticleTarget: target.Articles, ViewTarget: target.Views,
			History: make([]MonthResult, len(months)), ViewedArticles: []ArticleResult{},
		}
		views := make([]int64, len(months))
		var newViews int64
		var engagement float64
		for i, name := range months {
			result.History[i].Month = name
		}
		for _, post := range postsByAuthor[member.ID] {
			publishedMonth := ""
			switch post.Status {
			case "published":
				result.TotalPublished++
				publishedMonth = post.PublishedAt.In(month.Location()).Format(MonthLayout)
				if i, ok := monthIndex[publishedMonth]; ok {
					result.History[i].Articles++
				}
			case "scheduled":
				result.Scheduled++
			default:
				result.Drafts++
			}
			if traffic == nil {
				continue
			}
			for i, name := range months {
				views[i] += traffic.Months[name]["/"+post.Slug].Views
			}
			if current := traffic.Months[selected]["/"+post.Slug]; current.Views > 0 {
				engagement += current.EngagementSeconds
				isNew := publishedMonth == selected
				if isNew {
					newViews += current.Views
				}
				result.ViewedArticles = append(result.ViewedArticles, ArticleResult{post.ID, post.Title, post.Slug, current.Views, isNew})
			}
		}
		last := len(months) - 1
		result.Articles = result.History[last].Articles
		if traffic != nil {
			for i := range views {
				result.History[i].Views = &views[i]
			}
			result.Views = &views[last]
			result.NewArticleViews = &newViews
			if views[last] > 0 {
				perView := engagement / float64(views[last])
				result.EngagementSeconds = &perView
			}
		}
		sort.SliceStable(result.ViewedArticles, func(i, j int) bool {
			return result.ViewedArticles[i].Views > result.ViewedArticles[j].Views
		})
		result.KPIStatus = kpiStatus(result, elapsed)

		// Former staff and suspended accounts matter only for months they contributed to.
		current := member.Status == "active" && member.SystemRole != "reader"
		if current || result.Articles > 0 || views[last] > 0 {
			results = append(results, result)
		}
	}
	return results
}

func kpiStatus(result AuthorResult, elapsed float64) string {
	if result.ArticleTarget == 0 && result.ViewTarget == 0 {
		return StatusNone
	}
	met, behind, unknown := true, false, false
	check := func(value, target int64) {
		if target == 0 || value >= target {
			return
		}
		met = false
		// Compare with whole units: 0 of 4 articles is on pace until the first one is due.
		behind = behind || value < int64(math.Floor(float64(target)*elapsed))
	}
	check(result.Articles, result.ArticleTarget)
	if result.ViewTarget > 0 && result.Views == nil {
		unknown = true
	} else if result.Views != nil {
		check(*result.Views, result.ViewTarget)
	}
	switch {
	case !met && elapsed >= 1:
		return StatusMissed
	case behind:
		return StatusBehind
	case unknown:
		return StatusPending
	case met:
		return StatusAchieved
	default:
		return StatusOnTrack
	}
}
