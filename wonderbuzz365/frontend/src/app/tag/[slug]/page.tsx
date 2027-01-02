import { pageMetadata } from "@/lib/seo";
import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { archivePath, loadTag, type ArchiveProps } from "@/lib/archive";
import { ArchivePagination } from "@/components/shared/ArchivePagination";
import { ChevronRight } from "lucide-react";
import { ArticleCard } from "@/components/shared/ArticleCard";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: ArchiveProps): Promise<Metadata> {
  const data = await loadTag(props);
  return pageMetadata({
    title: data.page === 1 ? `#${data.tag.name}` : `#${data.tag.name} – Page ${data.page}`,
    description: `Read the latest stories about ${data.tag.name} on WonderBuzz365, from everyday life stories to articles that share useful knowledge.`,
    path: archivePath(`/tag/${encodeURIComponent(data.tag.slug)}`, data.page),
    image: data.articles[0]?.featured_image,
  });
}

export default async function TagPage(props: ArchiveProps) {
  const data = await loadTag(props);

  return (
    <div className="bg-white">
      <section className="border-b border-[#eaeaea] bg-[#fafafa] py-10 lg:py-12">
        <div className="container-editorial">
          <nav className="mb-4 flex items-center gap-1.5 font-ui text-xs text-[#777777]">
            <Link href="/" className="hover:text-[#504bdc]">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-semibold text-black">Topic</span>
          </nav>
          <h1 className="font-display text-3xl font-black text-black sm:text-4xl">
            <span className="text-[#504bdc]">#</span>
            {data.tag.name}
          </h1>
          <p className="mt-2 font-ui text-sm text-[#777777]">
            {data.total} {data.total === 1 ? "story" : "stories"} filed under
            this topic
          </p>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="container-editorial">
          <div className="grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {data.articles.map((art) => (
              <ArticleCard key={art.id} article={art} variant="standard" showExcerpt />
            ))}
          </div>
          <ArchivePagination base={`/tag/${encodeURIComponent(data.tag.slug)}`} page={data.page} pages={data.pages} />
        </div>
      </section>
    </div>
  );
}
