"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Award, Bookmark, Eye, FileText, Heart } from "lucide-react";
import type { TopAuthorStats } from "@/types/news";
import { useBookmarks } from "@/components/providers/BookmarkProvider";
import { formatViews } from "@/lib/api";
import { getArticleAuthorName } from "@/lib/article-author";

interface TopAuthorsSectionProps {
  authors: TopAuthorStats[];
}

type SortKey = "favorites" | "views" | "articles";

export function TopAuthorsSection({ authors }: TopAuthorsSectionProps) {
  const { bookmarkedIds, hydrated } = useBookmarks();
  const [sortBy, setSortBy] = useState<SortKey>("favorites");

  const liveAuthors = useMemo(() => {
    const withSavedCounts = authors.map((entry) => {
      const userSavedCount = hydrated
        ? entry.article_ids.filter((id) => bookmarkedIds.includes(id)).length
        : 0;
      return {
        ...entry,
        user_saved_count: userSavedCount,
      };
    });

    const sorted = withSavedCounts.sort((a, b) => {
      if (sortBy === "views") return b.total_views - a.total_views;
      if (sortBy === "articles") return b.article_count - a.article_count;
      return b.total_favorites - a.total_favorites;
    });

    return sorted.map((item, idx) => ({ ...item, displayRank: idx + 1 }));
  }, [authors, bookmarkedIds, hydrated, sortBy]);

  const leader = liveAuthors[0];
  const runnersUp = liveAuthors.slice(1, 5);

  if (!leader) return null;

  return (
    <section className="border-t border-[#eaeaea] bg-[#fafafa] py-14 lg:py-16">
      <div className="container-editorial">
        {/* Header + Sort Controls */}
        <div className="mb-8">
          <div className="flex flex-col justify-between gap-4 pb-4 md:flex-row md:items-end">
            <div>
              <div className="mb-1.5 inline-flex items-center gap-1.5 font-ui text-xs font-bold uppercase tracking-widest text-[#504bdc]">
                <Award className="h-4 w-4 text-[#e4a41e]" />
                <span>Reader Favorites</span>
              </div>
              <h2 className="font-display text-2xl font-black tracking-tight text-black sm:text-3xl">
                Top Authors
              </h2>
              <p className="mt-1 font-ui text-sm text-[#777777]">
                Journalists with the most-favorited stories across the WonderBuzz365 newsroom.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex border border-[#dddddd] bg-white p-0.5">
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
                        ? "bg-black text-white"
                        : "text-[#666666] hover:text-black"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <Link
                href="/authors"
                className="group inline-flex items-center gap-1.5 font-ui text-xs font-bold uppercase tracking-widest text-black transition-colors hover:text-[#504bdc]"
              >
                <span>Full Leaderboard</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
          <div className="section-divider-accent" />
        </div>

        {/* RANK #1 SPOTLIGHT CARD */}
        <div className="mb-6 grid grid-cols-1 overflow-hidden border border-black bg-black text-white lg:grid-cols-12">
          {/* Left: Author Portrait & Stats */}
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <div className="relative shrink-0">
                <Link href={`/author/${leader.author.slug}`}>
                  <img loading="lazy" decoding="async" width={112} height={112}
                    src={leader.author.avatar_url}
                    alt={getArticleAuthorName(leader.author)}
                    className="h-24 w-24 rounded-full object-cover ring-4 ring-[#e4a41e] sm:h-28 sm:w-28"
                  />
                </Link>
                <span className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-[#e4a41e] font-display text-sm font-black text-black shadow-md">
                  #01
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="bg-[#e4a41e] px-2.5 py-0.5 font-ui text-[10px] font-extrabold uppercase tracking-widest text-black">
                    Top Favorited Writer
                  </span>
                  {leader.beats.slice(0, 2).map((beat) => (
                    <span
                      key={beat}
                      className="border border-white/20 px-2 py-0.5 font-ui text-[10px] font-semibold uppercase tracking-wider text-white/75"
                    >
                      {beat}
                    </span>
                  ))}
                </div>

                <h3 className="mt-2.5 font-display text-2xl font-black tracking-tight text-white sm:text-3xl">
                  <Link
                    href={`/author/${leader.author.slug}`}
                    className="transition-colors hover:text-[#e4a41e]"
                  >
                    {getArticleAuthorName(leader.author)}
                  </Link>
                </h3>
                <p className="font-ui text-xs font-semibold uppercase tracking-wider text-[#9c99ff]">
                  {leader.author.role}
                </p>
                <p className="mt-3 font-serif text-sm leading-[1.7] text-white/75 line-clamp-2">
                  {leader.author.bio}
                </p>
              </div>
            </div>

            {/* Stats Strip */}
            <div className="mt-6 grid grid-cols-3 gap-4 border-t border-white/15 pt-5">
              <div>
                <div className="flex items-center gap-1.5 font-display text-xl font-black text-[#e4a41e] sm:text-2xl">
                  <Heart className="h-4 w-4 fill-current" />
                  <span>{leader.total_favorites.toLocaleString()}</span>
                </div>
                <p className="mt-0.5 font-ui text-[11px] uppercase tracking-wider text-white/60">
                  Total Favorites
                  {leader.user_saved_count > 0 && (
                    <span className="ml-1 text-[#e4a41e]">(+{leader.user_saved_count} you)</span>
                  )}
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 font-display text-xl font-black text-white sm:text-2xl">
                  <Eye className="h-4 w-4 text-[#9c99ff]" />
                  <span>{formatViews(leader.total_views)}</span>
                </div>
                <p className="mt-0.5 font-ui text-[11px] uppercase tracking-wider text-white/60">
                  Total Reads
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 font-display text-xl font-black text-white sm:text-2xl">
                  <FileText className="h-4 w-4 text-white/70" />
                  <span>{leader.article_count}</span>
                </div>
                <p className="mt-0.5 font-ui text-[11px] uppercase tracking-wider text-white/60">
                  Published Stories
                </p>
              </div>
            </div>
          </div>

          {/* Right: #1 Most-Favorited Story Preview */}
          <div className="flex flex-col justify-between border-t border-white/15 bg-white/[0.05] p-6 sm:p-8 lg:col-span-5 lg:border-l lg:border-t-0">
            <div>
              <span className="font-ui text-[11px] font-bold uppercase tracking-widest text-[#e4a41e]">
                Most-Favorited Story
              </span>
              <Link href={`/${leader.top_article.slug}`} className="group mt-3 block">
                <div className="aspect-[16/9] w-full overflow-hidden bg-white/10">
                  <img loading="lazy" decoding="async" width={112} height={112}
                    src={leader.top_article.featured_image}
                    alt={leader.top_article.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <h4 className="mt-3.5 font-display text-lg font-extrabold leading-snug text-white transition-colors group-hover:text-[#e4a41e] line-clamp-2">
                  {leader.top_article.title}
                </h4>
              </Link>
              <div className="mt-2.5 flex items-center gap-3 font-ui text-xs text-white/65">
                <span className="inline-flex items-center gap-1 font-semibold text-[#e4a41e]">
                  <Bookmark className="h-3.5 w-3.5 fill-current" />
                  {(leader.top_article.favorite_count ?? 0).toLocaleString()} favorites
                </span>
                <span>·</span>
                <span>{leader.top_article.category.name}</span>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-white/10">
              <Link
                href={`/author/${leader.author.slug}`}
                className="inline-flex items-center gap-1.5 font-ui text-xs font-bold uppercase tracking-widest text-white transition-colors hover:text-[#e4a41e]"
              >
                <span>Read all stories by {getArticleAuthorName(leader.author)}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* RANKED #2 – #5 GRID */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {runnersUp.map((item) => (
            <div
              key={item.author.id}
              className="group flex flex-col justify-between border border-[#e5e5e5] bg-white p-5 transition-all duration-200 hover:border-[#504bdc] hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/author/${item.author.slug}`} className="relative shrink-0">
                    <img loading="lazy" decoding="async" width={112} height={112}
                      src={item.author.avatar_url}
                      alt={getArticleAuthorName(item.author)}
                      className="h-16 w-16 rounded-full object-cover ring-2 ring-[#eaeaea] transition-all group-hover:ring-[#504bdc]"
                    />
                  </Link>
                  <span
                    className={`px-2.5 py-1 font-display text-sm font-black ${
                      item.displayRank === 2
                        ? "bg-[#504bdc] text-white"
                        : item.displayRank === 3
                          ? "bg-black text-white"
                          : "bg-[#f4f4f4] text-[#555555]"
                    }`}
                  >
                    #{String(item.displayRank).padStart(2, "0")}
                  </span>
                </div>

                <h3 className="mt-4 font-display text-lg font-black text-black">
                  <Link
                    href={`/author/${item.author.slug}`}
                    className="transition-colors hover:text-[#504bdc]"
                  >
                    {getArticleAuthorName(item.author)}
                  </Link>
                </h3>
                <p className="font-ui text-xs font-semibold text-[#504bdc]">
                  {item.author.role}
                </p>

                {/* Metrics Bar */}
                <div className="mt-4 flex items-center justify-between border-y border-[#eaeaea] py-2.5">
                  <div className="flex items-center gap-1.5 font-display text-sm font-black text-black">
                    <Heart className="h-3.5 w-3.5 fill-[#e4a41e] text-[#e4a41e]" />
                    <span>{item.total_favorites.toLocaleString()}</span>
                    <span className="font-ui text-[11px] font-medium text-[#777777]">favs</span>
                  </div>
                  <div className="font-ui text-[11px] font-semibold text-[#777777]">
                    {item.article_count} stories · {formatViews(item.total_views)}
                  </div>
                </div>

                {/* Top Favorited Story */}
                <div className="mt-3.5">
                  <span className="font-ui text-[10px] font-bold uppercase tracking-widest text-[#888888]">
                    Top Favorited Story
                  </span>
                  <Link
                    href={`/${item.top_article.slug}`}
                    className="mt-1 block font-display text-[13px] font-bold leading-snug text-black transition-colors hover:text-[#504bdc] line-clamp-2"
                  >
                    {item.top_article.title}
                  </Link>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#f0f0f0]">
                <Link
                  href={`/author/${item.author.slug}`}
                  className="inline-flex items-center gap-1 font-ui text-[11px] font-bold uppercase tracking-wider text-black hover:text-[#504bdc]"
                >
                  <span>View Profile</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
