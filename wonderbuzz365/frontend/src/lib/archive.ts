import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import type { Article, Author, CategoryPageData, Tag, TopAuthorStats } from "@/types/news";
import { serverApiGet } from "./http";

export interface ArchiveProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
}

export function archivePath(base: string, page: number) {
  return page === 1 ? base : `${base}?page=${page}`;
}

// Share one result between metadata and the rendered list for each request.
function archiveLoader<T extends { articles: Article[]; total: number }>(endpoint: string) {
  const load = cache(async (slug: string, page: number) => {
    const res = await serverApiGet<T>(
      `/api/v1/${endpoint}/${encodeURIComponent(slug)}?page=${page}&limit=50&summary=true`
    );
    if (!res?.data || (res.meta?.page ?? 1) !== page || page > (res.meta?.total_pages ?? 1)) {
      notFound();
    }
    return { ...res.data, page, pages: res.meta?.total_pages ?? 1 };
  });

  return async ({ params, searchParams }: ArchiveProps) => {
    const [{ slug }, { page = "1" }] = await Promise.all([params, searchParams]);
    if (typeof page !== "string" || !/^[1-9]\d*$/.test(page) || Number(page) > 1_000_000) notFound();
    return load(slug, Number(page));
  };
}

export const loadCategory = archiveLoader<CategoryPageData>("categories");
export const loadAuthor = archiveLoader<{
  author: Author;
  articles: Article[];
  stats: TopAuthorStats | null;
  total: number;
}>("authors");
export const loadTag = archiveLoader<{ tag: Tag; articles: Article[]; total: number }>("tags");
