import { pageMetadata } from "@/lib/seo";
import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Award, ChevronRight } from "lucide-react";
import { fetchAllCategories, fetchPageAds, fetchTopAuthors } from "@/lib/api";
import { AuthorsLeaderboardClient } from "@/components/authors/AuthorsLeaderboardClient";
import { AdCreative } from "@/components/shared/AdCreative";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "Top Authors",
  description: "Meet the journalists behind WonderBuzz365. Explore their reporting, reader favorites and latest stories across local news, culture, education and innovation.",
  path: "/authors",
  noindex: false,
});

export default async function TopAuthorsPage() {
  const [topAuthors, categories, ads] = await Promise.all([
    fetchTopAuthors(),
    fetchAllCategories(),
    fetchPageAds("Authors"),
  ]);
  const topAd = ads.find((ad) => ad.slotId === "authors-top-leaderboard");

  return (
    <div className="bg-white">
      {topAd && (
        <div className="border-b border-[#eaeaea] bg-[#fafafa] py-4">
          <div className="container-editorial">
            <AdCreative ad={topAd} variant="leaderboard" />
          </div>
        </div>
      )}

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
            share most often across WonderBuzz365.
          </p>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="container-editorial">
          <AuthorsLeaderboardClient
            authors={topAuthors}
            categories={categories}
          />
        </div>
      </section>
    </div>
  );
}
