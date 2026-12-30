package domain

import "time"

type Author struct {
	ID             uint64    `db:"id" json:"id"`
	Email          string    `db:"email" json:"email,omitempty"`
	PasswordHash   string    `db:"password_hash" json:"-"`
	SessionVersion uint64    `db:"session_version" json:"-"`
	Name           string    `db:"name" json:"name"`
	Slug           string    `db:"slug" json:"slug"`
	Role           string    `db:"newsroom_role" json:"role"`
	AvatarURL      string    `db:"avatar_url" json:"avatar_url"`
	Bio            string    `db:"bio" json:"bio"`
	Twitter        string    `db:"twitter_url" json:"twitter,omitempty"`
	LinkedIn       string    `db:"linkedin_url" json:"linkedin,omitempty"`
	SystemRole     string    `db:"system_role" json:"system_role,omitempty"`
	Status         string    `db:"status" json:"status,omitempty"`
	CreatedAt      time.Time `db:"created_at" json:"created_at,omitempty"`
	PostCount      int       `db:"post_count" json:"post_count,omitempty"`
}

type Category struct {
	ID          uint64  `db:"id" json:"id"`
	Name        string  `db:"name" json:"name"`
	Slug        string  `db:"slug" json:"slug"`
	Description string  `db:"description" json:"description"`
	ParentID    *uint64 `db:"parent_id" json:"parent_id,omitempty"`
	PostCount   int     `db:"post_count" json:"post_count"`
	SortOrder   int     `db:"sort_order" json:"sort_order"`
	ShowInNav   bool    `db:"show_in_nav" json:"show_in_nav"`
	ShowOnHome  bool    `db:"show_on_home" json:"show_on_home"`
	Language    string  `db:"language" json:"language"`
	IsFiction   bool    `db:"is_fiction" json:"is_fiction"`
}

type Tag struct {
	ID   uint64 `db:"id" json:"id"`
	Name string `db:"name" json:"name"`
	Slug string `db:"slug" json:"slug"`
}

type Article struct {
	SEOTitle       string     `db:"seo_title" json:"seoTitle,omitempty"`
	ModifiedAt     *time.Time `db:"modified_at" json:"modified_at,omitempty"`
	ID             uint64     `db:"id" json:"id"`
	Title          string     `db:"title" json:"title"`
	Slug           string     `db:"slug" json:"slug"`
	Excerpt        string     `db:"excerpt" json:"excerpt"`
	ContentHTML    string     `db:"content_html" json:"content_html"`
	ContentPlain   string     `db:"content_plain" json:"-"`
	FeaturedImage  string     `db:"featured_image" json:"featured_image"`
	ImageCaption   string     `db:"image_caption" json:"image_caption"`
	Format         string     `db:"format" json:"format"`
	VideoDuration  string     `db:"video_duration" json:"video_duration,omitempty"`
	VideoURL       string     `db:"video_url" json:"video_url,omitempty"`
	Status         string     `db:"status" json:"status"`
	IsFeatured     bool       `db:"is_featured" json:"is_featured"`
	IsRecommended  bool       `db:"is_recommended" json:"is_recommended"`
	IsExclusive    bool       `db:"-" json:"is_exclusive"`
	ViewCount      uint64     `db:"view_count" json:"view_count"`
	FavoriteCount  uint64     `db:"favorite_count" json:"favorite_count"`
	ReadingTimeMin int        `db:"reading_time_min" json:"reading_time_min"`
	AuthorID       uint64     `db:"author_id" json:"-"`
	CategoryID     uint64     `db:"category_id" json:"-"`
	PreviousPartID *uint64    `db:"previous_part_id" json:"previous_part_id"`
	PublishedAt    time.Time  `db:"published_at" json:"published_at"`
	Author         Author     `db:"-" json:"author"`
	Category       Category   `db:"-" json:"category"`
	Tags           []Tag      `db:"-" json:"tags"`
}

// StoryParts places a story in a series. Parts that are not published are left out.
type StoryParts struct {
	Number   int      `json:"number"`
	Previous *Article `json:"previous"`
	Next     *Article `json:"next"`
}

type TopAuthorStats struct {
	Author         Author    `json:"author"`
	Rank           int       `json:"rank"`
	TotalFavorites uint64    `json:"total_favorites"`
	TotalViews     uint64    `json:"total_views"`
	ArticleCount   int       `json:"article_count"`
	TopArticle     *Article  `json:"top_article"`
	TopArticles    []Article `json:"top_articles"`
	ArticleIDs     []uint64  `json:"article_ids"`
	Beats          []string  `json:"beats"`
}

type Subscriber struct {
	ID           uint64    `db:"id" json:"id"`
	Email        string    `db:"email" json:"email"`
	Status       string    `db:"status" json:"status"`
	Source       string    `db:"source" json:"source"`
	SubscribedAt time.Time `db:"subscribed_at" json:"subscribed_at"`
}

type StaticPage struct {
	Slug        string    `db:"slug" json:"slug"`
	Title       string    `db:"title" json:"title"`
	Subtitle    string    `db:"subtitle" json:"subtitle"`
	ContentHTML string    `db:"content_html" json:"content_html"`
	UpdatedAt   time.Time `db:"updated_at" json:"updated_at"`
}

type ContactMessage struct {
	ID        uint64    `db:"id" json:"id"`
	Name      string    `db:"name" json:"name"`
	Email     string    `db:"email" json:"email"`
	Subject   string    `db:"subject" json:"subject"`
	Message   string    `db:"message" json:"message"`
	CreatedAt time.Time `db:"created_at" json:"created_at"`
}

type AdSlot struct {
	SlotID     string    `db:"slot_id" json:"slotId"`
	Name       string    `db:"name" json:"name"`
	Page       string    `db:"page" json:"page"`
	Dimensions string    `db:"dimensions" json:"dimensions"`
	Provider   string    `db:"provider" json:"provider"`
	Enabled    bool      `db:"enabled" json:"enabled"`
	Code       string    `db:"code" json:"code"`
	UpdatedAt  time.Time `db:"updated_at" json:"updated_at"`
}

type HomePageData struct {
	HeroFeatured *Article              `json:"hero_featured"`
	Recommended  []Article             `json:"recommended"`
	Latest       []Article             `json:"latest"`
	Sections     []HomeCategorySection `json:"sections"`
}

type HomeCategorySection struct {
	Category Category  `json:"category"`
	Articles []Article `json:"articles"`
}

type AdminStats struct {
	TotalPosts         int                 `db:"total_posts" json:"total_posts"`
	PublishedPosts     int                 `db:"published_posts" json:"published_posts"`
	DraftPosts         int                 `db:"draft_posts" json:"draft_posts"`
	ScheduledPosts     int                 `db:"scheduled_posts" json:"scheduled_posts"`
	TotalViews         uint64              `db:"total_views" json:"total_views"`
	TotalFavorites     uint64              `db:"total_favorites" json:"total_favorites"`
	ActiveSubscribers  int                 `db:"active_subscribers" json:"active_subscribers"`
	TotalSubscribers   int                 `db:"total_subscribers" json:"total_subscribers"`
	ActiveAdSlots      int                 `db:"active_ad_slots" json:"active_ad_slots"`
	TotalAdSlots       int                 `db:"total_ad_slots" json:"total_ad_slots"`
	CategoryPostCounts []CategoryPostCount `db:"-" json:"category_post_counts"`
}

type CategoryPostCount struct {
	CategoryID uint64 `db:"category_id" json:"category_id"`
	PostCount  int    `db:"post_count" json:"post_count"`
}
