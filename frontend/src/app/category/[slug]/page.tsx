import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { fetchCategoryPageData } from "@/lib/api";
import { ArticleCard } from "@/components/shared/ArticleCard";
import { AdSlot } from "@/components/shared/AdSlot";

export const dynamic = "force-dynamic";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await fetchCategoryPageData(slug);
  if (!data) return { title: "Section Not Found" };
  return {
    title: data.category.name,
    description: data.category.description,
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const data = await fetchCategoryPageData(slug);

  if (!data) {
    notFound();
  }

  const { category, sibling_categories, featured, articles } = data;
  const isVideoSection = category.slug === "videos";

  return (
    <div className="bg-white">
      {/* TOP LEADERBOARD AD SLOT */}
      <div className="border-b border-[#eaeaea] bg-[#fafafa] py-4">
        <div className="container-editorial">
          <AdSlot slotId="category-top-leaderboard" variant="leaderboard" />
        </div>
      </div>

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
              All Stories in {category.name}
            </h2>
            <span className="font-ui text-xs font-semibold text-[#777777]">
              {articles.length} published stories
            </span>
          </div>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:col-span-9">
              {articles.map((art) => (
                <ArticleCard key={art.id} article={art} variant="standard" showExcerpt />
              ))}
            </div>

            <aside className="space-y-8 lg:col-span-3">
              <AdSlot slotId="category-sidebar-top" variant="rectangle" />
              <div className="lg:sticky lg:top-24">
                <AdSlot slotId="category-sidebar-sticky" variant="halfpage" />
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
