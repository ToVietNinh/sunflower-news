import { fill, labelsFor } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { fetchCategoryPageData, fetchPageAds } from "@/lib/api";
import { ArticleCard } from "@/components/shared/ArticleCard";
import { AdCreative } from "@/components/shared/AdCreative";

export const dynamic = "force-dynamic";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await fetchCategoryPageData(slug);
  if (!data) notFound();
  return pageMetadata({
    title: data.category.name,
    description: data.category.description,
    language: data.category.language,
    path: `/category/${encodeURIComponent(data.category.slug)}`,
    image: data.featured[0]?.featured_image,
  });
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const [data, ads] = await Promise.all([fetchCategoryPageData(slug), fetchPageAds("Category")]);

  if (!data) {
    notFound();
  }

  const { category, sibling_categories, featured } = data;
  // The newest three are shown above the list, so the list starts with the fourth.
  const articles = data.articles.filter((story) => !featured.some(({ id }) => id === story.id));
  const labels = labelsFor(category.language);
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
            <Link href="/" className="hover:text-brand">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-semibold text-black">{category.name}</span>
          </nav>

          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div lang={category.language} className="max-w-2xl">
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
                    lang={sib.language}
                    href={`/category/${sib.slug}`}
                    className={`border px-3.5 py-2 font-ui text-xs font-bold uppercase tracking-wider transition-colors ${
                      active
                        ? "border-black bg-night text-white"
                        : "border-[#dddddd] bg-white text-black hover:border-brand hover:text-brand"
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

      {/* ROW 2: NEWEST THREE */}
      {featured.length > 0 && (
        <section className="border-b border-[#eaeaea] py-10 lg:py-14">
          <div className="container-editorial grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <ArticleCard article={featured[0]} variant="featured" />
            </div>
            <div className="flex flex-col justify-between gap-6 lg:col-span-5 lg:border-l lg:border-[#eaeaea] lg:pl-10">
              {featured.slice(1, 3).map((art) => (
                <ArticleCard key={art.id} article={art} variant="standard" showExcerpt />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ROW 3: ALL SECTION STORIES WITH STICKY SIDEBAR AD */}
      {(articles.length > 0 || hasSidebarAds) && <section className="py-12 lg:py-16">
        <div className="container-editorial">
          <div className="mb-8 flex items-center justify-between border-b border-[#eaeaea] pb-3">
            <h2 lang={category.language} className="font-display text-xl font-black text-black">
              {fill(labels.allStoriesIn, { name: category.name })}
            </h2>
            <span className="font-ui text-xs font-semibold text-[#777777]">
              {data.articles.length} {data.articles.length === 1 ? "story" : "stories"}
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
        </div>
      </section>}
    </div>
  );
}
