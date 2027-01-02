import { pageMetadata } from "@/lib/seo";
import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { archivePath, loadCategory, type ArchiveProps } from "@/lib/archive";
import { ArchivePagination } from "@/components/shared/ArchivePagination";
import { ChevronRight } from "lucide-react";
import { fetchPageAds } from "@/lib/api";
import { ArticleCard } from "@/components/shared/ArticleCard";
import { AdCreative } from "@/components/shared/AdCreative";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: ArchiveProps): Promise<Metadata> {
  const { category, articles, page } = await loadCategory(props);
  return pageMetadata({
    title: page === 1 ? category.name : `${category.name} – Page ${page}`,
    description: category.description,
    path: archivePath(`/category/${encodeURIComponent(category.slug)}`, page),
    image: articles[0]?.featured_image,
  });
}

export default async function CategoryPage(props: ArchiveProps) {
  const [data, ads] = await Promise.all([loadCategory(props), fetchPageAds("Category")]);
  const { category, sibling_categories, page, pages, total } = data;
  const featured = page === 1 && data.articles.length > 3 ? data.featured : [];
  const articles = data.articles.slice(featured.length);
  const isVideoSection = category.slug === "videos";
  const topAd = ads.find((ad) => ad.slotId === "category-top-leaderboard");
  const sidebarTopAd = ads.find((ad) => ad.slotId === "category-sidebar-top");
  const sidebarStickyAd = ads.find((ad) => ad.slotId === "category-sidebar-sticky");
  const hasSidebarAds = Boolean(sidebarTopAd || sidebarStickyAd);

  return (
    <div className="bg-white">
      {topAd && (
        <div className="border-b border-[#eaeaea] bg-[#fafafa] py-4">
          <div className="container-editorial">
            <AdCreative ad={topAd} variant="leaderboard" />
          </div>
        </div>
      )}

      {/* ROW 1: CATEGORY HEADER + SIBLING CATEGORIES TABS */}
      <section className="border-b border-[#eaeaea] bg-[#fafafa] py-10 lg:py-12">
        <div className="container-editorial">
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex items-center gap-1.5 font-ui text-xs text-[#777777]"
          >
            <Link href="/" className="hover:text-[#504bdc]">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-semibold text-black">{category.name}</span>
          </nav>

          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <h1 className="font-display text-3xl font-black tracking-tight text-black sm:text-4xl lg:text-5xl">
                {category.name}
              </h1>
              <p className="mt-3 font-serif text-base leading-relaxed text-[#555555]">
                {category.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {sibling_categories.map((sib) => {
                const active = sib.slug === category.slug;
                return (
                  <Link
                    key={sib.slug}
                    href={`/category/${sib.slug}`}
                    className={`border px-3.5 py-2 font-ui text-xs font-bold uppercase tracking-wider transition-colors ${
                      active
                        ? "border-black bg-black text-white"
                        : "border-[#dddddd] bg-white text-black hover:border-[#504bdc] hover:text-[#504bdc]"
                    }`}
                  >
                    {sib.name}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ROW 2: FEATURED 3-ARTICLE SPLIT */}
      {featured.length > 0 && (
        <section
          className={`border-b py-10 lg:py-14 ${
            isVideoSection
              ? "border-white/15 bg-black text-white"
              : "border-[#eaeaea] bg-white"
          }`}
        >
          <div className="container-editorial">
            {isVideoSection ? (
              <div className="grid grid-cols-1 gap-7 md:grid-cols-3">
                {featured.map((art) => (
                  <ArticleCard key={art.id} article={art} variant="video" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <ArticleCard article={featured[0]} variant="featured" />
                </div>
                <div className="flex flex-col justify-between gap-6 lg:col-span-5 lg:border-l lg:border-[#eaeaea] lg:pl-10">
                  {featured.slice(1, 3).map((art) => (
                    <ArticleCard key={art.id} article={art} variant="standard" showExcerpt />
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ROW 3: ALL SECTION STORIES WITH STICKY SIDEBAR AD */}
      <section className="py-12 lg:py-16">
        <div className="container-editorial">
          <div className="mb-8 flex items-center justify-between border-b border-[#eaeaea] pb-3">
            <h2 className="font-display text-xl font-black text-black">
              {featured.length ? "More Stories" : "Stories"} in {category.name}
            </h2>
            <span className="font-ui text-xs font-semibold text-[#777777]">
              {total} published {total === 1 ? "story" : "stories"}
            </span>
          </div>

          <div className={hasSidebarAds ? "grid grid-cols-1 gap-10 lg:grid-cols-12" : ""}>
            <div className={`grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 ${hasSidebarAds ? "lg:col-span-9" : "lg:grid-cols-3"}`}>
              {articles.map((art) => (
                <ArticleCard key={art.id} article={art} variant="standard" showExcerpt />
              ))}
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
          <ArchivePagination base={`/category/${encodeURIComponent(category.slug)}`} page={page} pages={pages} />
        </div>
      </section>
    </div>
  );
}
