"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Trash2, ArrowRight } from "lucide-react";
import type { Article } from "@/types/news";
import { useBookmarks } from "@/components/providers/BookmarkProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { clientApiFetch } from "@/lib/http";
import { ArticleCard } from "@/components/shared/ArticleCard";

export default function BookmarksPage() {
  const { user } = useAuth();
  const { bookmarkedIds, clearBookmarks, hydrated, loadError, hasBrowserBookmarks, importBrowserBookmarks } = useBookmarks();
  const [articles, setArticles] = useState<Article[]>([]);
  const [recommended, setRecommended] = useState<Article[]>([]);
  const [loadedFor, setLoadedFor] = useState("");
  const [failedFor, setFailedFor] = useState("");
  const selection = JSON.stringify([user?.id ?? null, ...bookmarkedIds]);
  const loading = !hydrated || (bookmarkedIds.length > 0 && loadedFor !== selection && failedFor !== selection);
  const savedArticles = loadedFor === selection && bookmarkedIds.length ? articles : [];

  useEffect(() => {
    if (!hydrated || bookmarkedIds.length === 0) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      if (user) {
        return (await clientApiFetch<Article[]>("/api/v1/bookmarks/articles", { signal })).data;
      }
      const posts: Article[] = [];
      for (let start = 0; start < bookmarkedIds.length; start += 100) {
        const res = await clientApiFetch<Article[]>("/api/v1/posts/lookup", {
          method: "POST",
          body: JSON.stringify({ post_ids: bookmarkedIds.slice(start, start + 100) }),
          signal,
        });
        posts.push(...res.data);
      }
      return posts;
    }
    void load().then((posts) => {
      if (signal.aborted) return;
      setArticles(posts);
      setLoadedFor(selection);
      setFailedFor("");
    }).catch(() => {
      if (!signal.aborted) setFailedFor(selection);
    });
    return () => controller.abort();
  }, [bookmarkedIds, hydrated, selection, user]);

  useEffect(() => {
    const controller = new AbortController();
    void clientApiFetch<Article[]>("/api/v1/posts?recommended=true&limit=4", { signal: controller.signal })
      .then((res) => setRecommended(res.data))
      .catch(() => {});
    return () => controller.abort();
  }, []);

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
              Signed-in bookmarks follow your account. You can import bookmarks saved in this browser.
            </p>
          </div>

          {hasBrowserBookmarks && (
            <button type="button" onClick={importBrowserBookmarks} className="border border-[#dddddd] px-4 py-2 text-sm">
              Import browser bookmarks
            </button>
          )}
          {hydrated && bookmarkedIds.length > 0 && (
            <button
              type="button"
              onClick={clearBookmarks}
              className="inline-flex cursor-pointer items-center gap-2 border border-[#dddddd] bg-white px-4 py-2 font-ui text-xs font-bold uppercase tracking-wider text-[#555555] transition-colors hover:border-red-600 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear All ({bookmarkedIds.length})</span>
            </button>
          )}
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="container-editorial">
          {loadError || failedFor === selection ? (
            <p role="alert" className="py-16 text-center text-red-700">{loadError || "Could not load your saved articles."}</p>
          ) : loading ? (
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
