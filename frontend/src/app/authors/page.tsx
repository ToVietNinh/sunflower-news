import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Award, ChevronRight } from "lucide-react";
import { fetchAllArticles, fetchAllCategories, fetchTopAuthors } from "@/lib/api";
import { AuthorsLeaderboardClient } from "@/components/authors/AuthorsLeaderboardClient";
import { AdSlot } from "@/components/shared/AdSlot";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Top Authors",
  description:
    "Discover the top journalists on Sunflower News ranked by reader-favorited stories and readership.",
};

export default async function TopAuthorsPage() {
  const [topAuthors, allArticles, categories] = await Promise.all([
    fetchTopAuthors(),
    fetchAllArticles(),
    fetchAllCategories(),
  ]);

  return (
    <div className="bg-white">
      <div className="border-b border-[#eaeaea] bg-[#fafafa] py-4">
        <div className="container-editorial">
          <AdSlot slotId="authors-top-leaderboard" variant="leaderboard" />
        </div>
      </div>

      <section className="border-b border-[#eaeaea] bg-[#fafafa] py-10 lg:py-14">
        <div className="container-editorial">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex items-center gap-1.5 font-ui text-xs text-[#777777]"
          >
            <Link href="/" className="hover:text-[#504bdc]">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-semibold text-black">Top Authors</span>
          </nav>

          <div className="inline-flex items-center gap-2 bg-black px-3 py-1 font-ui text-[11px] font-bold uppercase tracking-widest text-[#e4a41e]">
            <Award className="h-3.5 w-3.5" />
            <span>Newsroom Leaderboard</span>
          </div>
          <h1 className="mt-3 font-display text-3xl font-black tracking-tight text-black sm:text-5xl">
            Top Favorited Authors
          </h1>
          <p className="mt-3 max-w-2xl font-serif text-base leading-relaxed text-[#555555]">
            Meet the reporters and visual storytellers whose dispatches readers save, revisit, and
            share most often across Sunflower News.
          </p>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="container-editorial">
          <AuthorsLeaderboardClient
            authors={topAuthors}
            allArticles={allArticles}
            categories={categories}
          />
        </div>
      </section>
    </div>
  );
}
