"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bookmark, Trash2, ArrowRight } from "lucide-react";
import type { Article } from "@/types/news";
import { useBookmarks } from "@/components/providers/BookmarkProvider";
import { getAllArticles } from "@/lib/api";
import { clientApiFetch } from "@/lib/http";
import { ArticleCard } from "@/components/shared/ArticleCard";

export default function BookmarksPage() {
  const { bookmarkedIds, clearBookmarks, hydrated } = useBookmarks();
  const [allArticles, setAllArticles] = useState<Article[]>(() => getAllArticles());

  useEffect(() => {
    void clientApiFetch<Article[]>("/api/v1/posts?limit=100")
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setAllArticles(res.data);
        }
      })
      .catch(() => {});
  }, []);

  const savedArticles = useMemo(
    () =>
      bookmarkedIds
        .map((id) => allArticles.find((a) => a.id === id))
        .filter((a): a is NonNullable<typeof a> => Boolean(a)),
    [bookmarkedIds, allArticles]
  );

  const recommended = useMemo(
    () => allArticles.filter((a) => a.is_recommended).slice(0, 4),
    [allArticles]
  );

  return (
    <div className="bg-white">
      <section className="border-b border-[#eaeaea] bg-[#fafafa] py-10 lg:py-12">
        <div className="container-editorial flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-2 font-ui text-xs font-bold uppercase tracking-widest text-[#504bdc]">
              <Bookmark className="h-3.5 w-3.5 fill-[#e4a41e] text-[#e4a41e]" />
              <span>Your Reading List</span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-black tracking-tight text-black sm:text-4xl">
              Favorite Articles
            </h1>
            <p className="mt-2 font-serif text-sm text-[#555555]">
              Stories you save are kept here — sign in to sync your bookmarks with the server.
            </p>
          </div>

          {hydrated && savedArticles.length > 0 && (
            <button
              type="button"
              onClick={clearBookmarks}
              className="inline-flex cursor-pointer items-center gap-2 border border-[#dddddd] bg-white px-4 py-2 font-ui text-xs font-bold uppercase tracking-wider text-[#555555] transition-colors hover:border-red-600 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear All ({savedArticles.length})</span>
            </button>
          )}
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="container-editorial">
          {!hydrated ? (
            <div className="py-16 text-center font-ui text-sm text-[#777777]">
              Loading your saved articles...
            </div>
          ) : savedArticles.length === 0 ? (
            <div className="border border-[#eaeaea] bg-[#fafafa] px-6 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#fdf2f1] text-[#504bdc]">
                <Bookmark className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-display text-2xl font-black text-black">
                No bookmarked posts yet
              </h2>
              <p className="mx-auto mt-2 max-w-md font-serif text-sm text-[#666666]">
                Tap the bookmark icon on any headline to save it for later reading.
              </p>
              <Link
                href="/"
                className="mt-6 inline-flex items-center gap-2 bg-black px-6 py-3 font-ui text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#504bdc]"
              >
                Explore Front Page <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {savedArticles.map((art) => (
                <ArticleCard key={art.id} article={art} variant="standard" showExcerpt />
              ))}
            </div>
          )}

          <div className="mt-16 border-t border-[#eaeaea] pt-12">
            <h2 className="mb-7 font-display text-2xl font-black text-black">
              Recommended Reading
            </h2>
            <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4">
              {recommended.map((art) => (
                <ArticleCard key={art.id} article={art} variant="standard" />
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
