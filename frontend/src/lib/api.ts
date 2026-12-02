import type {
  Article,
  ArticleDetailData,
  Author,
  Category,
  CategoryPageData,
  HomePageData,
  StaticPage,
  TopAuthorStats,
} from "@/types/news";
import { ARTICLES, AUTHORS, CATEGORIES, STATIC_PAGES, TAGS } from "./mock-data";
import { serverApiGet } from "./http";

/**
 * Assign deterministic editorial favorite counts and distribute selected beats across all 5 newsroom authors
 * so Top Authors leaderboards reflect realistic, varied engagement.
 */
const AUTHOR_OVERRIDE_BY_ARTICLE_ID: Record<number, number> = {
  105: 5, // Nadia Al-Mansoor (Urban Tree Canopy)
  202: 5, // Nadia Al-Mansoor (Elementary Principal Reading Hour)
  205: 5, // Nadia Al-Mansoor (Outdoor Kindergarten)
  501: 4, // Devon Brooks (Harbor Lighthouse Video)
  502: 4, // Devon Brooks (Street Violinist Video)
  503: 4, // Devon Brooks (Vertical Farm Video)
  504: 4, // Devon Brooks (Urban Architects Video)
};

function computeFavoriteCount(article: Article): number {
  if (typeof article.favorite_count === "number") return article.favorite_count;
  const baseRatio = article.is_featured ? 0.14 : article.is_recommended ? 0.115 : 0.085;
  const jitter = ((article.id * 37) % 140) + 45;
  return Math.round(article.view_count * baseRatio) + jitter;
}

const ENRICHED_ARTICLES: Article[] = ARTICLES.map((article) => {
  const overrideAuthorId = AUTHOR_OVERRIDE_BY_ARTICLE_ID[article.id];
  const resolvedAuthor = overrideAuthorId
    ? AUTHORS.find((a) => a.id === overrideAuthorId) ?? article.author
    : article.author;
  return {
    ...article,
    author: resolvedAuthor,
    favorite_count: computeFavoriteCount(article),
  };
});

/**
 * Data Access Layer for Sunflower News.
 * Currently backed by rich editorial mock data so the full UI can be experienced immediately.
 * When the Golang REST API (:8080) is connected, swap these helpers to fetch from
 * `process.env.NEXT_INTERNAL_API_URL || "http://127.0.0.1:8080"` with matching DTOs.
 */

const byLatest = (a: Article, b: Article) =>
  new Date(b.published_at).getTime() - new Date(a.published_at).getTime();

const byTrending = (a: Article, b: Article) => b.view_count - a.view_count;

export function getAllCategories(): Category[] {
  return [...CATEGORIES].sort((a, b) => a.sort_order - b.sort_order);
}

export function getAllArticles(): Article[] {
  return [...ENRICHED_ARTICLES].sort(byLatest);
}

export function getHomeData(): HomePageData {
  const sorted = getAllArticles();
  const heroFeatured = sorted.find((a) => a.is_featured) ?? sorted[0];
  const latest = sorted.filter((a) => a.id !== heroFeatured.id).slice(0, 6);
  const recommended = sorted
    .filter((a) => a.is_recommended && a.id !== heroFeatured.id)
    .slice(0, 6);

  return {
    hero_featured: heroFeatured,
    latest,
    recommended,
    local_news: sorted.filter((a) => a.category.slug === "local-news").slice(0, 6),
    education: sorted.filter((a) => a.category.slug === "education").slice(0, 5),
    innovation: sorted.filter((a) => a.category.slug === "innovation").slice(0, 5),
    latest_videos: sorted.filter((a) => a.format === "video").slice(0, 5),
    food_travel: sorted.filter((a) => a.category.slug === "food-travel").slice(0, 5),
    trending: [...ENRICHED_ARTICLES].sort(byTrending).slice(0, 5),
    categories: getAllCategories(),
  };
}

export function getCategoryPageData(slug: string): CategoryPageData | null {
  const category = CATEGORIES.find((c) => c.slug === slug);
  if (!category) return null;

  const list = getAllArticles().filter((a) => a.category.slug === slug);
  return {
    category,
    sibling_categories: getAllCategories(),
    featured: list.slice(0, 3),
    articles: list,
    total: list.length,
  };
}

export function getArticleDetail(slug: string): ArticleDetailData | null {
  const article = ENRICHED_ARTICLES.find((a) => a.slug === slug);
  if (!article) return null;

  const relatedSameCat = getAllArticles().filter(
    (a) => a.category.slug === article.category.slug && a.id !== article.id
  );
  const filler = getAllArticles().filter(
    (a) => a.category.slug !== article.category.slug && a.id !== article.id
  );
  const related = [...relatedSameCat, ...filler].slice(0, 4);
  const trending = [...ENRICHED_ARTICLES]
    .filter((a) => a.id !== article.id)
    .sort(byTrending)
    .slice(0, 5);

  return { article, related, trending };
}

export function searchArticles(query: string, categorySlug?: string): Article[] {
  const q = query.trim().toLowerCase();
  let list = getAllArticles();

  if (categorySlug && categorySlug !== "all") {
    list = list.filter((a) => a.category.slug === categorySlug);
  }

  if (!q) return list;

  return list.filter(
    (a) =>
      a.title.toLowerCase().includes(q) ||
      a.excerpt.toLowerCase().includes(q) ||
      a.category.name.toLowerCase().includes(q) ||
      a.author.name.toLowerCase().includes(q) ||
      a.tags.some((t) => t.name.toLowerCase().includes(q))
  );
}

export function getArticlesByCategoryPreview(slug: string, limit = 4): Article[] {
  return getAllArticles()
    .filter((a) => a.category.slug === slug)
    .slice(0, limit);
}

export function getTopAuthors(): TopAuthorStats[] {
  const all = getAllArticles();
  const ranked = AUTHORS.map((author) => {
    const authored = all.filter((a) => a.author.id === author.id);
    const sortedByFav = [...authored].sort(
      (a, b) => (b.favorite_count ?? 0) - (a.favorite_count ?? 0)
    );
    const totalFavorites = authored.reduce((sum, a) => sum + (a.favorite_count ?? 0), 0);
    const totalViews = authored.reduce((sum, a) => sum + a.view_count, 0);
    const beats = Array.from(new Set(authored.map((a) => a.category.name)));
    return {
      author,
      rank: 0,
      total_favorites: totalFavorites,
      total_views: totalViews,
      article_count: authored.length,
      top_article: sortedByFav[0] ?? all[0],
      article_ids: authored.map((a) => a.id),
      beats,
    };
  })
    .filter((entry) => entry.article_count > 0)
    .sort((a, b) => b.total_favorites - a.total_favorites)
    .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

  return ranked;
}

export function getAuthorPageData(
  slug: string
): { author: Author; articles: Article[]; stats: TopAuthorStats | null } | null {
  const author = AUTHORS.find((a) => a.slug === slug);
  if (!author) return null;
  const articles = getAllArticles().filter((a) => a.author.slug === slug);
  const stats = getTopAuthors().find((entry) => entry.author.slug === slug) ?? null;
  return { author, articles, stats };
}

export function getTagPageData(slug: string) {
  const tag = Object.values(TAGS).find((t) => t.slug === slug);
  if (!tag) return null;
  const articles = getAllArticles().filter((a) => a.tags.some((t) => t.slug === slug));
  return { tag, articles };
}

export function getStaticPage(slug: string): StaticPage | null {
  return STATIC_PAGES[slug] ?? null;
}

export function formatPublishDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatViews(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

// ============================================================================
// Async Live Go REST API Fetchers (with graceful mock fallback for offline/build)
// ============================================================================

export async function fetchAllCategories(): Promise<Category[]> {
  const res = await serverApiGet<Category[]>("/api/v1/categories");
  if (res?.data && res.data.length > 0) return res.data;
  return getAllCategories();
}

export async function fetchAllArticles(): Promise<Article[]> {
  const res = await serverApiGet<Article[]>("/api/v1/posts?limit=50");
  if (res?.data && res.data.length > 0) return res.data;
  return getAllArticles();
}

export async function fetchHomeData(): Promise<HomePageData & { top_authors?: TopAuthorStats[] }> {
  const res = await serverApiGet<HomePageData & { top_authors?: TopAuthorStats[] }>("/api/v1/home");
  if (res?.data && res.data.hero_featured) {
    return res.data;
  }
  return { ...getHomeData(), top_authors: getTopAuthors() };
}

export async function fetchCategoryPageData(slug: string): Promise<CategoryPageData | null> {
  const res = await serverApiGet<CategoryPageData>(`/api/v1/categories/${encodeURIComponent(slug)}?limit=50`);
  if (res?.data && res.data.category) return res.data;
  return getCategoryPageData(slug);
}

export async function fetchArticleDetail(slug: string): Promise<ArticleDetailData | null> {
  const res = await serverApiGet<ArticleDetailData>(`/api/v1/posts/${encodeURIComponent(slug)}`);
  if (res?.data && res.data.article) return res.data;
  return getArticleDetail(slug);
}

export async function fetchTopAuthors(): Promise<TopAuthorStats[]> {
  const res = await serverApiGet<TopAuthorStats[]>("/api/v1/authors?sort=favorites");
  if (res?.data && res.data.length > 0) return res.data;
  return getTopAuthors();
}

export async function fetchAuthorPageData(
  slug: string
): Promise<{ author: Author; articles: Article[]; stats: TopAuthorStats | null } | null> {
  const res = await serverApiGet<{
    author: Author;
    articles: Article[];
    stats: TopAuthorStats | null;
  }>(`/api/v1/authors/${encodeURIComponent(slug)}`);
  if (res?.data && res.data.author) return res.data;
  return getAuthorPageData(slug);
}

export async function fetchTagPageData(slug: string) {
  const res = await serverApiGet<{ tag: { id: number; name: string; slug: string }; articles: Article[] }>(
    `/api/v1/tags/${encodeURIComponent(slug)}`
  );
  if (res?.data && res.data.tag) return res.data;
  return getTagPageData(slug);
}

export async function fetchStaticPage(slug: string): Promise<StaticPage | null> {
  const res = await serverApiGet<StaticPage>(`/api/v1/pages/${encodeURIComponent(slug)}`);
  if (res?.data && res.data.slug) return res.data;
  return getStaticPage(slug);
}
