import type {
  Article,
  NavigationArticle,
  AdPlacement,
  ArticleDetailData,
  Author,
  Category,
  CategoryPageData,
  HomePageData,
  StaticPage,
  TopAuthorStats,
} from "@/types/news";
import { cache } from "react";
import { ApiError, serverApiGet } from "./http";
import { hasAdCreative } from "./ads";
import { decodeSlug } from "./slug";

export const fetchActiveAds = cache(async (): Promise<AdPlacement[]> => {
  try {
    const response = await serverApiGet<AdPlacement[]>("/api/v1/ads");
    return (response?.data ?? []).filter(hasAdCreative);
  } catch {
    return [];
  }
});

export async function fetchPageAds(page: string): Promise<AdPlacement[]> {
  return (await fetchActiveAds()).filter((ad) => ad.page === page || ad.page === "Global");
}

export async function fetchHomeAds(): Promise<AdPlacement[]> {
  return fetchPageAds("Homepage");
}

export async function fetchArticleAds(): Promise<AdPlacement[]> {
  return fetchPageAds("Article");
}

export function formatPublishDate(iso: string, language = "en"): string {
  return new Intl.DateTimeFormat(language, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

export function formatViews(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export async function fetchAllCategories(): Promise<Category[]> {
  return (await serverApiGet<Category[]>("/api/v1/categories"))?.data ?? [];
}

export async function fetchAllArticles(): Promise<Article[]> {
  return (await serverApiGet<Article[]>("/api/v1/posts?limit=50"))?.data ?? [];
}

export const fetchHomeData = cache(async (): Promise<HomePageData> => {
  const res = await serverApiGet<HomePageData>("/api/v1/home");
  if (!res?.data) throw new ApiError(503, "FEED_UNAVAILABLE", "Could not load the homepage feed");
  return res.data;
});

export async function fetchCategoryPageData(slug: string): Promise<CategoryPageData | null> {
  const res = await serverApiGet<CategoryPageData>(`/api/v1/categories/${encodeURIComponent(decodeSlug(slug))}?limit=50`);
  return res?.data ?? null;
}

export async function fetchArticleDetail(slug: string): Promise<ArticleDetailData | null> {
  const res = await serverApiGet<ArticleDetailData>(`/api/v1/posts/${encodeURIComponent(decodeSlug(slug))}`);
  return res?.data ?? null;
}

export async function fetchTopAuthors(): Promise<TopAuthorStats[]> {
  return (await serverApiGet<TopAuthorStats[]>("/api/v1/authors?sort=favorites"))?.data ?? [];
}

export async function fetchAuthorPageData(
  slug: string
): Promise<{ author: Author; articles: Article[]; stats: TopAuthorStats | null } | null> {
  const res = await serverApiGet<{
    author: Author;
    articles: Article[];
    stats: TopAuthorStats | null;
  }>(`/api/v1/authors/${encodeURIComponent(decodeSlug(slug))}`);
  return res?.data ?? null;
}

export async function fetchTagPageData(slug: string) {
  const res = await serverApiGet<{ tag: { id: number; name: string; slug: string }; articles: Article[] }>(
    `/api/v1/tags/${encodeURIComponent(decodeSlug(slug))}`
  );
  return res?.data ?? null;
}

export async function fetchStaticPage(slug: string): Promise<StaticPage | null> {
  const res = await serverApiGet<StaticPage>(`/api/v1/pages/${encodeURIComponent(decodeSlug(slug))}`);
  return res?.data ?? null;
}

export async function fetchNavigation(): Promise<{ articles: NavigationArticle[]; trending: NavigationArticle[] }> {
  return (await serverApiGet<{ articles: NavigationArticle[]; trending: NavigationArticle[] }>("/api/v1/navigation"))?.data ?? { articles: [], trending: [] };
}
