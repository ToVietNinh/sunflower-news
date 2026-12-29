import { pageMetadata } from "@/lib/seo";
import { getArticleAuthorName } from "@/lib/article-author";
import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Award, ChevronRight, Eye, FileText, Heart } from "lucide-react";
import { fetchAuthorPageData, formatViews } from "@/lib/api";
import { ArticleCard } from "@/components/shared/ArticleCard";

export const dynamic = "force-dynamic";

interface AuthorPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: AuthorPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await fetchAuthorPageData(slug);
  if (!data) notFound();
  const authorName = getArticleAuthorName(data.author);
  return pageMetadata({
    title: authorName,
    description: data.author.bio || `Read the latest articles by ${authorName} on WonderBuzz365. Browse their everyday life stories and knowledge articles, and explore more from this author.`,
    path: `/author/${encodeURIComponent(slug)}`,
    image: data.author.avatar_url,
  });
}

export default async function AuthorPage({ params }: AuthorPageProps) {
  const { slug } = await params;
  const data = await fetchAuthorPageData(slug);
  if (!data) notFound();

  const { author, articles, stats } = data;
  const authorName = getArticleAuthorName(author);

  return (
    <div className="bg-white">
      <section className="border-b border-[#eaeaea] bg-[#fafafa] py-12 lg:py-16">
        <div className="container-editorial max-w-5xl">
          <nav className="mb-6 flex items-center gap-1.5 font-ui text-xs text-[#777777]">
            <Link href="/" className="hover:text-[#504bdc]">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href="/authors" className="hover:text-[#504bdc]">
              Top Authors
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-semibold text-black">{authorName}</span>
          </nav>

          <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
            <img loading="lazy" decoding="async" width={112} height={112}
              src={author.avatar_url}
              alt={authorName}
              className="h-24 w-24 rounded-full object-cover ring-4 ring-white shadow-md sm:h-28 sm:w-28"
            />
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-ui text-xs font-bold uppercase tracking-widest text-[#504bdc]">
                  {author.role}
                </span>
                {stats && (
                  <span className="inline-flex items-center gap-1 bg-[#e4a41e] px-2.5 py-0.5 font-ui text-[11px] font-extrabold uppercase tracking-wider text-black">
                    <Award className="h-3 w-3" /> Rank #{stats.rank} Most Favorited
                  </span>
                )}
              </div>
              <h1 className="mt-1.5 font-display text-3xl font-black text-black sm:text-4xl">
                {authorName}
              </h1>
              <p className="mt-2.5 max-w-2xl font-serif text-sm leading-[1.75] text-[#444444] sm:text-base">
                {author.bio}
              </p>

              {stats && (
                <div className="mt-5 flex flex-wrap items-center gap-6 border-t border-[#e5e5e5] pt-4">
                  <div className="flex items-center gap-1.5 font-display text-base font-black text-black">
                    <Heart className="h-4 w-4 fill-[#e4a41e] text-[#e4a41e]" />
                    <span>{stats.total_favorites.toLocaleString()}</span>
                    <span className="font-ui text-xs font-medium text-[#777777]">favorites</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-ui text-xs font-semibold text-[#555555]">
                    <Eye className="h-4 w-4 text-[#504bdc]" />
                    <span>{formatViews(stats.total_views)} total reads</span>
                  </div>
                  <div className="flex items-center gap-1.5 font-ui text-xs font-semibold text-[#555555]">
                    <FileText className="h-4 w-4 text-[#777777]" />
                    <span>{stats.article_count} published stories</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="container-editorial">
          <h2 className="mb-8 border-b border-[#eaeaea] pb-3 font-display text-xl font-black text-black">
            Stories by {authorName} ({articles.length})
          </h2>
          <div className="grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((art) => (
              <ArticleCard key={art.id} article={art} variant="standard" showExcerpt />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
