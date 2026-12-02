"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Award, Bookmark, Eye, FileText, Heart } from "lucide-react";
import type { Article, Category, TopAuthorStats } from "@/types/news";
import { useBookmarks } from "@/components/providers/BookmarkProvider";
import { formatViews } from "@/lib/api";

interface AuthorsLeaderboardClientProps {
  authors: TopAuthorStats[];
  allArticles: Article[];
  categories: Category[];
}

type SortKey = "favorites" | "views" | "articles";

export function AuthorsLeaderboardClient({
  authors,
  allArticles,
  categories,
}: AuthorsLeaderboardClientProps) {
  const { bookmarkedIds, hydrated } = useBookmarks();
  const [selectedBeat, setSelectedBeat] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortKey>("favorites");

  const ranked = useMemo(() => {
    const filtered = authors.filter((entry) => {
      if (selectedBeat === "all") return true;
      return entry.beats.includes(selectedBeat);
    });

    const enriched = filtered.map((entry) => {
      const userSaved = hydrated
        ? entry.article_ids.filter((id) => bookmarkedIds.includes(id)).length
        : 0;
      const topTwo = allArticles
        .filter((a) => a.author.id === entry.author.id)
        .sort((a, b) => (b.favorite_count ?? 0) - (a.favorite_count ?? 0))
        .slice(0, 2);

      return {
        ...entry,
        live_favorites: entry.total_favorites + userSaved,
        user_saved: userSaved,
        top_two: topTwo,
      };
    });

    return enriched
      .sort((a, b) => {
        if (sortBy === "views") return b.total_views - a.total_views;
        if (sortBy === "articles") return b.article_count - a.article_count;
        return b.live_favorites - a.live_favorites;
      })
      .map((item, idx) => ({ ...item, displayRank: idx + 1 }));
  }, [authors, allArticles, selectedBeat, sortBy, bookmarkedIds, hydrated]);

  return (
    <div className="space-y-10">
      {/* Filter & Sort Controls */}
      <div className="flex flex-col justify-between gap-4 border border-[#eaeaea] bg-[#fafafa] p-4 md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedBeat("all")}
            className={`cursor-pointer border px-3.5 py-1.5 font-ui text-xs font-bold uppercase tracking-wider transition-colors ${
              selectedBeat === "all"
                ? "border-black bg-black text-white"
                : "border-[#dddddd] bg-white text-black hover:border-[#504bdc]"
            }`}
          >
            All Beats
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setSelectedBeat(cat.name)}
              className={`cursor-pointer border px-3.5 py-1.5 font-ui text-xs font-bold uppercase tracking-wider transition-colors ${
                selectedBeat === cat.name
                  ? "border-black bg-black text-white"
                  : "border-[#dddddd] bg-white text-black hover:border-[#504bdc]"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="inline-flex shrink-0 border border-[#dddddd] bg-white p-0.5">
          {(
            [
              { key: "favorites", label: "Most Favorited" },
              { key: "views", label: "Most Read" },
              { key: "articles", label: "Most Stories" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSortBy(tab.key)}
              className={`cursor-pointer px-3 py-1.5 font-ui text-[11px] font-bold uppercase tracking-wider transition-colors ${
                sortBy === tab.key
                  ? "bg-[#504bdc] text-white"
                  : "text-[#666666] hover:text-black"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Ranked Leaderboard Rows */}
      <div className="space-y-6">
        {ranked.map((entry) => {
          const isTop1 = entry.displayRank === 1;
          const badgeStyle =
            entry.displayRank === 1
              ? "bg-[#e4a41e] text-black"
              : entry.displayRank === 2
                ? "bg-[#504bdc] text-white"
                : entry.displayRank === 3
                  ? "bg-black text-white"
                  : "bg-[#f4f4f4] text-[#444444]";

          return (
            <article
              key={entry.author.id}
              className={`grid grid-cols-1 border transition-shadow hover:shadow-md lg:grid-cols-12 ${
                isTop1 ? "border-2 border-black bg-[#fdf2f1]/50" : "border-[#eaeaea] bg-white"
              }`}
            >
              {/* Left: Rank + Profile + Stats */}
              <div className="flex flex-col justify-between p-6 sm:p-7 lg:col-span-6">
                <div className="flex items-start gap-4 sm:gap-5">
                  <div className="flex flex-col items-center gap-2">
                    <span
                      className={`flex h-10 w-12 items-center justify-center font-display text-base font-black ${badgeStyle}`}
                    >
                      #{String(entry.displayRank).padStart(2, "0")}
                    </span>
                    {isTop1 && <Award className="h-5 w-5 text-[#e4a41e]" />}
                  </div>

                  <Link href={`/author/${entry.author.slug}`} className="shrink-0">
                    <img
                      src={entry.author.avatar_url}
                      alt={entry.author.name}
                      className="h-20 w-20 rounded-full object-cover ring-4 ring-white shadow-sm"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <span className="font-ui text-[11px] font-bold uppercase tracking-widest text-[#504bdc]">
                      {entry.author.role}
                    </span>
                    <h2 className="mt-0.5 font-display text-2xl font-black text-black">
                      <Link
                        href={`/author/${entry.author.slug}`}
                        className="hover:text-[#504bdc]"
                      >
                        {entry.author.name}
                      </Link>
                    </h2>
                    <p className="mt-2 font-serif text-sm leading-[1.65] text-[#555555]">
                      {entry.author.bio}
                    </p>
                  </div>
                </div>

                {/* Metrics Row */}
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#eaeaea] pt-4">
                  <div className="flex flex-wrap items-center gap-5">
                    <div className="flex items-center gap-1.5 font-display text-lg font-black text-black">
                      <Heart className="h-4 w-4 fill-[#e4a41e] text-[#e4a41e]" />
                      <span>{entry.live_favorites.toLocaleString()}</span>
                      <span className="font-ui text-xs font-medium text-[#777777]">
                        favorites
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 font-ui text-xs font-semibold text-[#555555]">
                      <Eye className="h-3.5 w-3.5 text-[#504bdc]" />
                      <span>{formatViews(entry.total_views)} reads</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-ui text-xs font-semibold text-[#555555]">
                      <FileText className="h-3.5 w-3.5 text-[#777777]" />
                      <span>{entry.article_count} stories</span>
                    </div>
                  </div>

                  <Link
                    href={`/author/${entry.author.slug}`}
                    className="inline-flex items-center gap-1.5 font-ui text-xs font-bold uppercase tracking-wider text-black hover:text-[#504bdc]"
                  >
                    <span>Full Profile</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {/* Right: Top 2 Most-Favorited Stories */}
              <div className="border-t border-[#eaeaea] bg-[#fafafa] p-6 sm:p-7 lg:col-span-6 lg:border-l lg:border-t-0">
                <p className="mb-4 font-ui text-[11px] font-bold uppercase tracking-widest text-[#777777]">
                  Most-Favorited Stories by {entry.author.name}
                </p>
                <div className="space-y-4">
                  {entry.top_two.map((story) => (
                    <Link
                      key={story.id}
                      href={`/${story.slug}`}
                      className="group flex items-start gap-3.5 border-b border-[#eaeaea] pb-4 last:border-b-0 last:pb-0"
                    >
                      <img
                        src={story.featured_image}
                        alt={story.title}
                        className="h-16 w-24 shrink-0 object-cover bg-[#eaeaea]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 font-ui text-[11px]">
                          <span className="font-bold uppercase tracking-wider text-[#504bdc]">
                            {story.category.name}
                          </span>
                          <span className="text-[#cccccc]">·</span>
                          <span className="inline-flex items-center gap-1 font-bold text-black">
                            <Bookmark className="h-3 w-3 fill-[#e4a41e] text-[#e4a41e]" />
                            {(story.favorite_count ?? 0).toLocaleString()}
                          </span>
                        </div>
                        <h3 className="mt-1 font-display text-sm font-bold leading-snug text-black transition-colors group-hover:text-[#504bdc] line-clamp-2">
                          {story.title}
                        </h3>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
