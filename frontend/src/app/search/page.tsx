"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import type { Article, Category } from "@/types/news";
import { getAllCategories, searchArticles } from "@/lib/api";
import { clientApiFetch } from "@/lib/http";
import { ArticleCard } from "@/components/shared/ArticleCard";
import { AdSlot } from "@/components/shared/AdSlot";

function SearchResultsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQuery = searchParams.get("q") ?? "";
  const initialCat = searchParams.get("cat") ?? "all";

  const [query, setQuery] = useState(initialQuery);
  const [selectedCat, setSelectedCat] = useState(initialCat);
  const [categories, setCategories] = useState<Category[]>(() => getAllCategories());
  const [remoteResults, setRemoteResults] = useState<Article[] | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void clientApiFetch<Category[]>("/api/v1/categories")
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) setCategories(res.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ limit: "30" });
        if (query.trim()) params.set("q", query.trim());
        if (selectedCat !== "all") params.set("category", selectedCat);
        const res = await clientApiFetch<Article[]>(`/api/v1/search?${params.toString()}`);
        if (!cancelled && Array.isArray(res.data)) {
          setRemoteResults(res.data);
        }
      } catch {
        if (!cancelled) setRemoteResults(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, selectedCat]);

  const fallbackResults = useMemo(
    () => searchArticles(query, selectedCat),
    [query, selectedCat]
  );
  const results = remoteResults !== null ? remoteResults : fallbackResults;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (selectedCat !== "all") params.set("cat", selectedCat);
    router.replace(`/search${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <div className="bg-white">
      <div className="border-b border-[#eaeaea] bg-[#fafafa] py-4">
        <div className="container-editorial">
          <AdSlot slotId="search-top-leaderboard" variant="leaderboard" />
        </div>
      </div>

      <section className="border-b border-[#eaeaea] bg-[#fafafa] py-10 lg:py-12">
        <div className="container-editorial">
          <p className="font-ui text-xs font-bold uppercase tracking-widest text-[#504bdc]">
            Archive Search
          </p>
          <h1 className="mt-2 font-display text-3xl font-black tracking-tight text-black sm:text-4xl">
            {query.trim() ? `Search results for “${query.trim()}”` : "Search Sunflower News"}
          </h1>

          <form
            onSubmit={handleSubmit}
            className="mt-6 flex max-w-2xl border border-[#d8d8d8] bg-white focus-within:border-[#504bdc]"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search headlines, topics, authors..."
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
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-9">
              <p className="mb-8 font-ui text-xs font-bold uppercase tracking-wider text-[#777777]">
                {loading
                  ? "Searching archive..."
                  : `Showing ${results.length} ${results.length === 1 ? "story" : "stories"}`}
              </p>

              {results.length === 0 ? (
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

            <aside className="space-y-8 lg:col-span-3">
              <AdSlot slotId="search-sidebar-top" variant="rectangle" />
              <div className="lg:sticky lg:top-24">
                <AdSlot slotId="search-sidebar-sticky" variant="halfpage" />
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="container-editorial py-20 text-center font-ui text-sm text-[#777777]">
          Loading search...
        </div>
      }
    >
      <SearchResultsContent />
    </Suspense>
  );
}
