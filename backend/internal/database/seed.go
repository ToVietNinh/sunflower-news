package database

import (
	"context"
	"fmt"
	"log/slog"
	"time"

	"github.com/jmoiron/sqlx"
	"sunflower-news/backend/internal/auth"
	"sunflower-news/backend/internal/domain"
	"sunflower-news/backend/internal/repository"
)

// SeedIfEmpty populates realistic editorial data when the database has no articles yet.
func SeedIfEmpty(ctx context.Context, db *sqlx.DB) error {
	var count int
	if err := db.GetContext(ctx, &count, `SELECT COUNT(*) FROM posts`); err != nil {
		return err
	}
	if count > 0 {
		return nil
	}
	slog.Info("seeding initial Sunflower News editorial data into MySQL")
	return Seed(ctx, db)
}

func Seed(ctx context.Context, db *sqlx.DB) error {
	repo := repository.NewNewsRepository(db)
	defaultHash, err := auth.HashPassword("Admin@12345")
	if err != nil {
		return err
	}

	// 1. Users / Journalists
	seedUsers := []domain.Author{
		{
			Email:        "elena.vance@sunflowernews.com",
			PasswordHash: defaultHash,
			Name:         "Elena Vance",
			Slug:         "elena-vance",
			Role:         "Senior Metro Correspondent",
			AvatarURL:    "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=240&q=80",
			Bio:          "Elena covers civic policy, neighborhood transformations, and human-interest reporting across metropolitan America. Former investigative fellow with 12 years in digital journalism.",
			SystemRole:   "admin",
			Status:       "active",
		},
		{
			Email:        "marcus.holloway@sunflowernews.com",
			PasswordHash: defaultHash,
			Name:         "Marcus Holloway",
			Slug:         "marcus-holloway",
			Role:         "Technology & Science Editor",
			AvatarURL:    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&q=80",
			Bio:          "Marcus writes about clean energy breakthroughs, applied artificial intelligence, and the research labs shaping the next decade of everyday life.",
			SystemRole:   "editor",
			Status:       "active",
		},
		{
			Email:        "clara.lindholm@sunflowernews.com",
			PasswordHash: defaultHash,
			Name:         "Clara Lindholm",
			Slug:         "clara-lindholm",
			Role:         "Culture, Food & Travel Writer",
			AvatarURL:    "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=240&q=80",
			Bio:          "Clara explores independent kitchens, regional heritage trails, and slow travel across coastal towns and hidden mountain valleys.",
			SystemRole:   "author",
			Status:       "active",
		},
		{
			Email:        "devon.brooks@sunflowernews.com",
			PasswordHash: defaultHash,
			Name:         "Devon Brooks",
			Slug:         "devon-brooks",
			Role:         "Visual Journalism & Video Producer",
			AvatarURL:    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=240&q=80",
			Bio:          "Devon directs mini-documentaries and on-the-scene field dispatches spotlighting artisans, preservationists, and neighborhood changemakers.",
			SystemRole:   "author",
			Status:       "active",
		},
		{
			Email:        "nadia.almansoor@sunflowernews.com",
			PasswordHash: defaultHash,
			Name:         "Nadia Al-Mansoor",
			Slug:         "nadia-al-mansoor",
			Role:         "Education & Climate Correspondent",
			AvatarURL:    "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=240&q=80",
			Bio:          "Nadia reports on public school innovation, urban forestry, and the community coalitions building climate-resilient neighborhoods.",
			SystemRole:   "author",
			Status:       "active",
		},
	}

	userIDBySlug := map[string]uint64{}
	for i := range seedUsers {
		u := seedUsers[i]
		existing, err := repo.GetUserByEmail(ctx, u.Email)
		if err == nil {
			userIDBySlug[u.Slug] = existing.ID
			continue
		}
		if err := repo.CreateUser(ctx, &u); err != nil {
			return fmt.Errorf("seed user %s: %w", u.Email, err)
		}
		userIDBySlug[u.Slug] = u.ID
	}

	// 2. Categories
	seedCats := []domain.Category{
		{Name: "Local News", Slug: "local-news", Description: "Ground-level reporting on civic initiatives, neighborhood stories, community resilience, and regional developments.", SortOrder: 1, ShowInNav: true, ShowOnHome: true},
		{Name: "Education", Slug: "education", Description: "Inside classrooms, universities, public libraries, and the educators reimagining how the next generation learns.", SortOrder: 2, ShowInNav: true, ShowOnHome: true},
		{Name: "Innovation", Slug: "innovation", Description: "Breakthrough engineering, sustainable architecture, healthcare tech, and founders building durable solutions.", SortOrder: 3, ShowInNav: true, ShowOnHome: true},
		{Name: "Food & Travel", Slug: "food-travel", Description: "Neighborhood bakeries, regional cuisines, weekend escapes, and unforgettable routes off the beaten path.", SortOrder: 4, ShowInNav: true, ShowOnHome: true},
		{Name: "Videos", Slug: "videos", Description: "Short documentaries, on-the-scene dispatches, and intimate studio conversations filmed by our visual journalism desk.", SortOrder: 5, ShowInNav: true, ShowOnHome: true},
	}

	catIDBySlug := map[string]uint64{}
	for i := range seedCats {
		c := seedCats[i]
		existing, err := repo.GetCategoryBySlug(ctx, c.Slug)
		if err == nil {
			catIDBySlug[c.Slug] = existing.ID
			continue
		}
		if err := repo.CreateCategory(ctx, &c); err != nil {
			return fmt.Errorf("seed category %s: %w", c.Slug, err)
		}
		catIDBySlug[c.Slug] = c.ID
	}

	// 3. Editorial Articles
	now := time.Now().UTC()
	type seedPost struct {
		title, slug, excerpt, img, caption, format, vidDur, authorSlug, catSlug string
		featured, recommended                                                    bool
		views, favs                                                              uint64
		hoursAgo                                                                 int
		tags                                                                     []string
	}

	sampleBody := func(lead, heading1, quote, heading2 string) string {
		return fmt.Sprintf(
			`<p>%s</p>
<p>Over the past eighteen months, reporters from Sunflower News visited twelve districts to document how practical neighborhood coalitions are delivering durable results.</p>
<h2>%s</h2>
<p>Transparent weekly dashboards and open town halls turned early skeptics into active contributors across the region.</p>
<blockquote><p>&ldquo;%s&rdquo;</p></blockquote>
<h2>%s</h2>
<p>As the next fiscal cycle approaches, municipal leaders and independent watchdogs agree that lasting change starts with steady, community-led stewardship.</p>`,
			lead, heading1, quote, heading2,
		)
	}

	posts := []seedPost{
		{
			title: "How One Coastal Town Turned an Abandoned Rail Corridor Into a 9-Mile Civic Lifeline",
			slug: "coastal-town-abandoned-rail-corridor-civic-lifeline",
			excerpt: "After sitting rusting behind chain-link fences for four decades, the old harbor freight line now links six neighborhoods, three schools, and a thriving farmers market.",
			img: "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1400&q=85",
			caption: "Aerial view of the greenway spine linking residential neighborhoods with the waterfront.",
			format: "article", authorSlug: "elena-vance", catSlug: "local-news",
			featured: true, recommended: true, views: 18420, favs: 2680, hoursAgo: 2,
			tags: []string{"Community", "Urbanism"},
		},
		{
			title: "The Night Shift Volunteers Keeping Rural Rescue Shelters Open Through Winter Storms",
			slug: "night-shift-volunteers-rural-rescue-shelters-winter-storms",
			excerpt: "When freezing rain knocked out power across three counties, an unlikely network of retirees, mechanics, and veterinarians kept every kennel warm until dawn.",
			img: "https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=1200&q=80",
			caption: "Volunteers check on shelter animals during the overnight community response effort.",
			format: "article", authorSlug: "elena-vance", catSlug: "local-news",
			recommended: true, views: 15210, favs: 1940, hoursAgo: 5,
			tags: []string{"Human Interest", "Community"},
		},
		{
			title: "City Council Approves Zero-Fare Weekend Transit Pilot Across Four Core Bus Routes",
			slug: "city-council-approves-zero-fare-weekend-transit-pilot",
			excerpt: "Ridership data from early trials suggests eliminating Saturday and Sunday bus fares boosts downtown foot traffic while easing neighborhood parking congestion.",
			img: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=1200&q=80",
			caption: "Commuters boarding downtown transit along the newly designated zero-fare corridor.",
			format: "article", authorSlug: "elena-vance", catSlug: "local-news",
			views: 9840, favs: 920, hoursAgo: 10,
			tags: []string{"Urbanism", "Community"},
		},
		{
			title: "Inside the Historic Neighborhood Cinema Saved by 1,200 Co-Op Member-Owners",
			slug: "historic-neighborhood-cinema-saved-coop-member-owners",
			excerpt: "Refusing to let a 1938 Art Deco movie house become another vacant lot, residents pooled modest shares to restore both the marquee and its community mission.",
			img: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=80",
			caption: "The restored main auditorium of the cooperative Lyric Theatre ahead of a weekend screening.",
			format: "article", authorSlug: "clara-lindholm", catSlug: "local-news",
			recommended: true, views: 11320, favs: 1410, hoursAgo: 14,
			tags: []string{"Community", "Human Interest"},
		},
		{
			title: "Urban Tree Canopy Initiative Reaches 15,000 Plantings in Heat-Prone Districts",
			slug: "urban-tree-canopy-initiative-15000-plantings",
			excerpt: "Thermal satellite maps guided arborists directly to paved residential blocks where summer street temperatures previously ran nine degrees hotter.",
			img: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1200&q=80",
			caption: "Sunlit green canopy corridors help lower summer ambient street temperatures.",
			format: "article", authorSlug: "nadia-al-mansoor", catSlug: "local-news",
			views: 7650, favs: 830, hoursAgo: 22,
			tags: []string{"Climate", "Urbanism"},
		},
		{
			title: "Why High Schools Are Bringing Back Hands-On Woodworking, Robotics, and Civic Debate",
			slug: "high-schools-bringing-back-woodworking-robotics-civic-debate",
			excerpt: "A growing wave of public districts is pairing rigorous academics with tangible studio work — and seeing attendance and graduation rates climb in tandem.",
			img: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1400&q=80",
			caption: "High school students collaborating on applied studio research projects.",
			format: "article", authorSlug: "marcus-holloway", catSlug: "education",
			recommended: true, views: 13450, favs: 1620, hoursAgo: 7,
			tags: []string{"Public Schools", "Community"},
		},
		{
			title: "How One Elementary Principal Eliminated Homework Battles With a 40-Minute Reading Hour",
			slug: "elementary-principal-eliminated-homework-40-minute-reading-hour",
			excerpt: "Replacing repetitive worksheets with daily independent reading and family storytelling produced the district's strongest literacy gains in a decade.",
			img: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=1200&q=80",
			caption: "Open-shelf reading corners have become the centerpiece of modern elementary literacy programs.",
			format: "article", authorSlug: "nadia-al-mansoor", catSlug: "education",
			recommended: true, views: 10920, favs: 1380, hoursAgo: 18,
			tags: []string{"Public Schools", "Human Interest"},
		},
		{
			title: "Inside the Solid-State Battery Factory Promising 10-Minute Charging Without Rare Cobalt",
			slug: "solid-state-battery-factory-10-minute-charging-no-cobalt",
			excerpt: "Pilot production lines are finally moving ceramic-electrolyte cells out of university labs and into real winter road tests.",
			img: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1400&q=85",
			caption: "Precision circuitry and next-generation battery diagnostics inside the pilot assembly facility.",
			format: "article", authorSlug: "marcus-holloway", catSlug: "innovation",
			recommended: true, views: 16890, favs: 2150, hoursAgo: 6,
			tags: []string{"Clean Energy", "Climate"},
		},
		{
			title: "Small Rural Hospitals Deploy Offline Medical AI to Spot Stroke Scans in 90 Seconds",
			slug: "rural-hospitals-offline-medical-ai-stroke-scans",
			excerpt: "Running entirely on local hospital servers with zero cloud latency, triage models alert on-call neurologists minutes faster when every heartbeat counts.",
			img: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1200&q=80",
			caption: "Edge-deployed clinical triage software is narrowing the emergency response gap in rural medicine.",
			format: "article", authorSlug: "marcus-holloway", catSlug: "innovation",
			recommended: true, views: 14110, favs: 1740, hoursAgo: 20,
			tags: []string{"Artificial Intelligence", "Community"},
		},
		{
			title: "The Quiet Revival of Heritage Grain Bakeries Turning Small Main Streets Into Destinations",
			slug: "quiet-revival-heritage-grain-bakeries-small-main-streets",
			excerpt: "Stone-milled rye, 36-hour natural fermentation, and direct partnerships with regional grain farmers are drawing weekend travelers two hours off the interstate.",
			img: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=1400&q=85",
			caption: "Morning pastries and heritage grain loaves fresh from the hearth at a small-town bakery.",
			format: "article", authorSlug: "clara-lindholm", catSlug: "food-travel",
			recommended: true, views: 14780, favs: 1860, hoursAgo: 9,
			tags: []string{"Culinary", "Slow Travel"},
		},
		{
			title: "Five Scenic Overnight Train Routes Redefining Slow Winter Travel",
			slug: "five-scenic-overnight-train-routes-slow-winter-travel",
			excerpt: "Skip airport security lines and wake up to snow-dusted pine valleys, dining-car coffee, and unhurried conversations with fellow passengers.",
			img: "https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=1200&q=80",
			caption: "Overnight passenger rail offers a calm, scenic alternative to winter congestion.",
			format: "article", authorSlug: "clara-lindholm", catSlug: "food-travel",
			views: 11240, favs: 1190, hoursAgo: 19,
			tags: []string{"Slow Travel"},
		},
		{
			title: "Watch: Inside the 48-Hour Restoration of a 100-Year-Old Harbor Lighthouse Lens",
			slug: "video-restoration-100-year-old-harbor-lighthouse-lens",
			excerpt: "Our visual desk climbs 142 spiral iron steps with master optical preservationists polishing 300 hand-ground prisms by hand.",
			img: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1000&q=80",
			caption: "Documentary dispatch: maritime preservationists restoring the historic coastal beacon.",
			format: "video", vidDur: "08:42", authorSlug: "devon-brooks", catSlug: "videos",
			recommended: true, views: 19420, favs: 2340, hoursAgo: 3,
			tags: []string{"Documentary", "Human Interest"},
		},
		{
			title: "Mini-Doc: The Street Violinist Teaching Free After-School Lessons in a Subway Plaza",
			slug: "video-street-violinist-free-after-school-lessons",
			excerpt: "Every afternoon at 4 p.m., retired conservatory violinist David Okafor hands out quarter-size instruments to neighborhood kids.",
			img: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1000&q=80",
			caption: "Short documentary profiling neighborhood music mentorship in action.",
			format: "video", vidDur: "06:15", authorSlug: "devon-brooks", catSlug: "videos",
			views: 14600, favs: 1520, hoursAgo: 15,
			tags: []string{"Documentary", "Community"},
		},
	}

	for _, sp := range posts {
		if _, err := repo.GetPostBySlug(ctx, sp.slug); err == nil {
			continue
		}
		art := &domain.Article{
			Title:         sp.title,
			Slug:          sp.slug,
			Excerpt:       sp.excerpt,
			ContentHTML:   sampleBody(sp.excerpt, "What Changed on the Ground", "Durable progress rarely arrives with fanfare — it starts with citizens solving practical problems together.", "Looking Ahead to the Next Chapter"),
			FeaturedImage: sp.img,
			ImageCaption:  sp.caption,
			Format:        sp.format,
			VideoDuration: sp.vidDur,
			Status:        "published",
			IsFeatured:    sp.featured,
			IsRecommended: sp.recommended,
			ViewCount:     sp.views,
			FavoriteCount: sp.favs,
			AuthorID:      userIDBySlug[sp.authorSlug],
			CategoryID:    catIDBySlug[sp.catSlug],
			PublishedAt:   now.Add(-time.Duration(sp.hoursAgo) * time.Hour),
		}
		if err := repo.CreatePost(ctx, art, sp.tags); err != nil {
			return fmt.Errorf("seed post %s: %w", sp.slug, err)
		}
	}

	// 4. Static Pages
	pages := []domain.StaticPage{
		{Slug: "about-us", Title: "About Sunflower News", Subtitle: "Where voices unite, stories flourish, and community thrives through independent journalism.", ContentHTML: "<p>Sunflower News is an independent digital newspaper covering civic life, education, practical innovation, and regional culture.</p>"},
		{Slug: "contact-us", Title: "Contact Us", Subtitle: "Send a news tip, correction, or inquiry to our editorial desk.", ContentHTML: "<p>Reach our editors at <strong>editors@sunflowernews.com</strong> or submit a message using the form below.</p>"},
		{Slug: "privacy-policy", Title: "Privacy Policy", Subtitle: "How we protect your personal information and respect your inbox.", ContentHTML: "<p>We collect only the minimum data needed to run your account and newsletter preferences. We never sell reader data.</p>"},
		{Slug: "cookie-policy", Title: "Cookie Policy", Subtitle: "Transparent details on essential cookies and local storage.", ContentHTML: "<p>Essential cookies keep login sessions secure and preserve your Favorite Articles reading list.</p>"},
		{Slug: "terms-of-service", Title: "Terms of Service", Subtitle: "Guidelines for reading and sharing Sunflower News.", ContentHTML: "<p>All original reporting and photography belong to Sunflower News and credited contributors.</p>"},
	}
	for i := range pages {
		if err := repo.UpsertStaticPage(ctx, &pages[i]); err != nil {
			return err
		}
	}

	// 5. Ad Slots (matching frontend AdSlot IDs)
	adSlots := []domain.AdSlot{
		{SlotID: "home-top-leaderboard", Name: "Homepage Top Leaderboard", Page: "Homepage", Dimensions: "970×90 / 320×100", Provider: "Google AdSense", Enabled: true, Code: "ca-pub-xxxxxxxxxxxxxxxx / 1001"},
		{SlotID: "home-local-sidebar", Name: "Homepage Local News Sidebar", Page: "Homepage", Dimensions: "300×600 Sticky", Provider: "Google AdSense", Enabled: true, Code: "ca-pub-xxxxxxxxxxxxxxxx / 1002"},
		{SlotID: "home-mid-billboard", Name: "Homepage Mid Billboard", Page: "Homepage", Dimensions: "970×250 / 300×250", Provider: "Google Ad Manager", Enabled: true, Code: "/123456/sunflower_home_mid"},
		{SlotID: "home-pre-video-leaderboard", Name: "Homepage Pre-Video Banner", Page: "Homepage", Dimensions: "970×90 / 320×100", Provider: "Google AdSense", Enabled: true, Code: "ca-pub-xxxxxxxxxxxxxxxx / 1003"},
		{SlotID: "home-bottom-billboard", Name: "Homepage Bottom Billboard", Page: "Homepage", Dimensions: "970×250 / 300×250", Provider: "Google AdSense", Enabled: true, Code: "ca-pub-xxxxxxxxxxxxxxxx / 1004"},
		{SlotID: "article-top-leaderboard", Name: "Article Top Leaderboard", Page: "Article", Dimensions: "970×90 / 320×100", Provider: "Google AdSense", Enabled: true, Code: "ca-pub-xxxxxxxxxxxxxxxx / 2001"},
		{SlotID: "article-in-content-mid", Name: "Article Mid In-Content", Page: "Article", Dimensions: "Fluid / 336×280", Provider: "Google AdSense", Enabled: true, Code: "ca-pub-xxxxxxxxxxxxxxxx / 2002"},
		{SlotID: "article-after-content", Name: "Article End-of-Story", Page: "Article", Dimensions: "Fluid / 728×90", Provider: "Google AdSense", Enabled: true, Code: "ca-pub-xxxxxxxxxxxxxxxx / 2003"},
		{SlotID: "article-sidebar-top", Name: "Article Sidebar Top", Page: "Article", Dimensions: "300×250", Provider: "Google Ad Manager", Enabled: true, Code: "/123456/sunflower_art_side1"},
		{SlotID: "article-sidebar-sticky", Name: "Article Sidebar Sticky Skyscraper", Page: "Article", Dimensions: "300×600 Sticky", Provider: "Google AdSense", Enabled: true, Code: "ca-pub-xxxxxxxxxxxxxxxx / 2004"},
		{SlotID: "category-top-leaderboard", Name: "Category Top Leaderboard", Page: "Category", Dimensions: "970×90 / 320×100", Provider: "Google AdSense", Enabled: true, Code: "ca-pub-xxxxxxxxxxxxxxxx / 3001"},
		{SlotID: "category-sidebar-sticky", Name: "Category Sidebar Sticky", Page: "Category", Dimensions: "300×600 Sticky", Provider: "Google AdSense", Enabled: true, Code: "ca-pub-xxxxxxxxxxxxxxxx / 3002"},
		{SlotID: "global-sticky-bottom", Name: "Global Sticky Bottom Anchor", Page: "Global", Dimensions: "728×90 / 320×50", Provider: "Google AdSense", Enabled: true, Code: "ca-pub-xxxxxxxxxxxxxxxx / 9001"},
	}
	for _, s := range adSlots {
		_, err := db.ExecContext(ctx, `
			INSERT IGNORE INTO ad_slots (slot_id, name, page, dimensions, provider, enabled, code)
			VALUES (?, ?, ?, ?, ?, ?, ?)
		`, s.SlotID, s.Name, s.Page, s.Dimensions, s.Provider, s.Enabled, s.Code)
		if err != nil {
			return err
		}
	}

	// 6. Sample Subscribers
	for _, email := range []string{"sarah.jenkins@gmail.com", "david.chen@outlook.com", "amanda.brooks@proton.me"} {
		_ = repo.SubscribeNewsletter(ctx, email, "Seed")
	}

	slog.Info("MySQL seed completed", "default_admin", "elena.vance@sunflowernews.com")
	return nil
}
