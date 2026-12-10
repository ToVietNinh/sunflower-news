"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import type { AdPlacement, Article, Category } from "@/types/news";
import { clientApiFetch } from "@/lib/http";
import { ArticleCard } from "@/components/shared/ArticleCard";
import { AdCreative } from "@/components/shared/AdCreative";

function SearchResultsContent({ ads }: { ads: AdPlacement[] }) {
  const topAd = ads.find((ad) => ad.slotId === "search-top-leaderboard");
  const sidebarTopAd = ads.find((ad) => ad.slotId === "search-sidebar-top");
  const sidebarStickyAd = ads.find((ad) => ad.slotId === "search-sidebar-sticky");
  const hasSidebarAds = Boolean(sidebarTopAd || sidebarStickyAd);
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQuery = searchParams.get("q") ?? "";
  const initialCat = searchParams.get("cat") ?? "all";

  const [query, setQuery] = useState(initialQuery);
  const [selectedCat, setSelectedCat] = useState(initialCat);
  const [categories, setCategories] = useState<Category[]>([]);
  const [remote, setRemote] = useState<{ key: string; articles: Article[]; failed?: boolean }>();
  const request = new URLSearchParams({ limit: "30" });
  if (query.trim()) request.set("q", query.trim());
  if (selectedCat !== "all") request.set("category", selectedCat);
  const key = request.toString();

  useEffect(() => {
    void clientApiFetch<Category[]>("/api/v1/categories")
      .then((res) => {
        if (Array.isArray(res.data)) setCategories(res.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await clientApiFetch<Article[]>(`/api/v1/search?${key}`, { signal: controller.signal });
        if (!controller.signal.aborted) setRemote({ key, articles: res.data });
      } catch {
        if (!controller.signal.aborted) setRemote({ key, articles: [], failed: true });
      }
    }, 180);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [key]);

  const loading = remote?.key !== key;
  const results = loading ? [] : remote.articles;
  const failed = !loading && remote.failed;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (selectedCat !== "all") params.set("cat", selectedCat);
    router.replace(`/search${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <div className="bg-white">
      {topAd && (
        <div className="border-b border-[#eaeaea] bg-[#fafafa] py-4">
          <div className="container-editorial">
            <AdCreative ad={topAd} variant="leaderboard" />
          </div>
        </div>
      )}

      <section className="border-b border-[#eaeaea] bg-[#fafafa] py-10 lg:py-12">
        <div className="container-editorial">
          <p className="font-ui text-xs font-bold uppercase tracking-widest text-[#504bdc]">
            Archive Search
          </p>
          <h1 className="mt-2 font-display text-3xl font-black tracking-tight text-black sm:text-4xl">
            {query.trim() ? `Search results for “${query.trim()}”` : "Search WonderBuzz365"}
          </h1>

          <form
            onSubmit={handleSubmit}
            className="mt-6 flex max-w-2xl border border-[#d8d8d8] bg-white focus-within:border-[#504bdc]"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search headlines and articles…"
              className="h-12 flex-1 px-4 font-ui text-sm outline-none"
            />
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-2 bg-black px-6 font-ui text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#504bdc]"
            >
              <Search className="h-4 w-4" />
              <span>Search</span>
            </button>
          </form>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCat("all")}
              className={`cursor-pointer border px-3.5 py-1.5 font-ui text-xs font-bold uppercase tracking-wider transition-colors ${
                selectedCat === "all"
                  ? "border-black bg-black text-white"
                  : "border-[#dddddd] bg-white text-black hover:border-[#504bdc]"
              }`}
            >
              All Sections
            </button>
            {categories.map((c) => (
              <button
                key={c.slug}
                type="button"
                onClick={() => setSelectedCat(c.slug)}
                className={`cursor-pointer border px-3.5 py-1.5 font-ui text-xs font-bold uppercase tracking-wider transition-colors ${
                  selectedCat === c.slug
                    ? "border-black bg-black text-white"
                    : "border-[#dddddd] bg-white text-black hover:border-[#504bdc]"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="container-editorial">
          <div className={hasSidebarAds ? "grid grid-cols-1 gap-10 lg:grid-cols-12" : ""}>
            <div className={hasSidebarAds ? "lg:col-span-9" : "mx-auto w-full max-w-5xl"}>
              <p className="mb-8 font-ui text-xs font-bold uppercase tracking-wider text-[#777777]">
                {loading
                  ? "Searching archive..."
                  : failed ? "" : `Showing ${results.length} ${results.length === 1 ? "story" : "stories"}`}
              </p>

              {failed ? (
                <p role="alert" className="text-red-700">Search is temporarily unavailable.</p>
              ) : loading ? null : results.length === 0 ? (
                <div className="border border-[#eaeaea] bg-[#fafafa] px-6 py-16 text-center">
                  <h2 className="font-display text-xl font-black text-black">
                    No matching stories found
                  </h2>
                  <p className="mt-2 font-serif text-sm text-[#666666]">
                    Try broadening your keywords or switching back to All Sections.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {results.map((art) => (
                    <ArticleCard key={art.id} article={art} variant="horizontal" />
                  ))}
                </div>
              )}
            </div>

            {hasSidebarAds && (
              <aside aria-label="Advertisement" className="space-y-8 lg:col-span-3">
                {sidebarTopAd && <AdCreative ad={sidebarTopAd} variant="rectangle" />}
                {sidebarStickyAd && (
                  <div className="lg:sticky lg:top-24">
                    <AdCreative ad={sidebarStickyAd} variant="halfpage" />
                  </div>
                )}
              </aside>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export function SearchResultsClient({ ads }: { ads: AdPlacement[] }) {
  return (
    <Suspense
      fallback={
        <div className="container-editorial py-20 text-center font-ui text-sm text-[#777777]">
          Loading search...
        </div>
      }
    >
      <SearchResultsContent ads={ads} />
    </Suspense>
  );
}
