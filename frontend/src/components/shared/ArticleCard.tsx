import { ArticleImage } from "./ArticleImage";
import React from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import type { Article } from "@/types/news";
import { formatPublishDate } from "@/lib/api";
import { getArticleAuthorName, hasNamedByline } from "@/lib/article-author";
import { BookmarkButton } from "./BookmarkButton";

interface ArticleCardProps {
  article: Article;
  variant?: "hero" | "featured" | "standard" | "compact" | "video" | "horizontal";
  showExcerpt?: boolean;
  showMeta?: boolean;
}

export function ArticleCard({
  article,
  variant = "standard",
  showExcerpt = false,
  showMeta = true,
}: ArticleCardProps) {
  const href = `/${article.slug}`;
  const catHref = `/category/${article.category.slug}`;
  const authorName = getArticleAuthorName(article.author);

  if (variant === "hero") {
    return (
      <article className="group flex flex-col">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#f4f4f4]">
          <Link href={href} className="block h-full w-full">
            <ArticleImage
              src={article.featured_image}
              loading="eager"
              fetchPriority="high"
              sizes="(max-width: 1023px) calc(100vw - 32px), 700px"
              alt={article.title}
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
          </Link>
          <div className="absolute right-3 top-3 z-10">
            <BookmarkButton
              articleId={article.id}
              articleTitle={article.title}
              variant="overlay"
            />
          </div>
        </div>

        <div className="pt-5">
          <div className="mb-2.5 flex items-center gap-3">
            <Link
              href={catHref}
              className="font-ui text-[13px] font-semibold uppercase tracking-wider text-[#504bdc] transition-colors hover:text-black"
            >
              {article.category.name}
            </Link>
            <span className="h-1 w-1 rounded-full bg-[#cccccc]" />
            <span className="font-ui text-xs text-[#777777]">
              {formatPublishDate(article.published_at)}
            </span>
          </div>

          <h2 className="font-display text-2xl font-black leading-[1.15] tracking-tight text-black transition-colors group-hover:text-[#504bdc] sm:text-3xl lg:text-[36px]">
            <Link href={href}>{article.title}</Link>
          </h2>

          <p className="mt-3.5 font-serif text-[15px] leading-[1.75] text-[#444444]">
            {article.excerpt}
          </p>

          <div className="mt-4 flex items-center gap-2.5 pt-2">
            <ArticleImage
              src={article.author.avatar_url}
              sizes="40px"
              alt={authorName}
              className="h-7 w-7 rounded-full object-cover"
            />
            <Link
              href={`/author/${article.author.slug}`}
              className="font-ui text-xs font-bold text-black hover:text-[#504bdc]"
            >
              By {authorName}
            </Link>
          </div>
        </div>
      </article>
    );
  }

  if (variant === "compact") {
    return (
      <article className="group flex items-start gap-4 border-b border-[#eaeaea] py-4 first:pt-0 last:border-b-0 last:pb-0">
        <Link
          href={href}
          className="relative h-20 w-24 shrink-0 overflow-hidden bg-[#f4f4f4] sm:h-[84px] sm:w-[110px]"
        >
          <ArticleImage
            src={article.featured_image}
              sizes="110px"
            alt={article.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {article.format === "video" && (
            <span className="absolute bottom-1.5 left-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/80 text-white">
              <Play className="h-3 w-3 fill-current" />
            </span>
          )}
        </Link>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="mb-1 flex items-center justify-between gap-2">
            <Link
              href={catHref}
              className="font-ui text-[12px] font-semibold uppercase tracking-wide text-[#504bdc] hover:text-black"
            >
              {article.category.name}
            </Link>
            <BookmarkButton
              articleId={article.id}
              articleTitle={article.title}
              className="h-7 w-7 shrink-0 border-transparent bg-transparent hover:border-[#eaeaea]"
            />
          </div>
          <h3 className="font-display text-[15px] font-bold leading-[1.28] text-black transition-colors group-hover:text-[#504bdc] line-clamp-2 sm:text-[16px]">
            <Link href={href}>{article.title}</Link>
          </h3>
          {showMeta && (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 font-ui text-[11px] text-[#777777]">
              <Link href={`/author/${article.author.slug}`} className="font-semibold hover:text-[#504bdc]">
                By {authorName}
              </Link>
              <span>·</span>
              {formatPublishDate(article.published_at)}
            </div>
          )}
        </div>
      </article>
    );
  }

  if (variant === "video") {
    return (
      <article className="group flex flex-col">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-white/10">
          <Link href={href} className="block h-full w-full">
            <ArticleImage
              src={article.featured_image}
              alt={article.title}
              className="h-full w-full object-cover opacity-90 transition-all duration-500 group-hover:scale-105 group-hover:opacity-100"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
            <div className="absolute bottom-3 left-3 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e4a41e] text-black shadow-md transition-transform duration-300 group-hover:scale-110">
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              </span>
              {article.video_duration && (
                <span className="bg-black/80 px-2 py-0.5 font-ui text-[11px] font-semibold text-white">
                  {article.video_duration}
                </span>
              )}
            </div>
          </Link>
          <div className="absolute right-2.5 top-2.5">
            <BookmarkButton
              articleId={article.id}
              articleTitle={article.title}
              variant="dark"
            />
          </div>
        </div>

        <div className="pt-3.5">
          <span className="font-ui text-[11px] font-semibold uppercase tracking-wider text-[#e4a41e]">
            Video Dispatch
          </span>
          <h3 className="mt-1 font-display text-[15px] font-bold leading-[1.28] text-white transition-colors group-hover:text-[#e4a41e] line-clamp-3">
            <Link href={href}>{article.title}</Link>
          </h3>
        </div>
      </article>
    );
  }

  if (variant === "featured") {
    return (
      <article className="group flex h-full flex-col">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#f4f4f4]">
          <Link href={href} className="block h-full w-full">
            <ArticleImage
              src={article.featured_image}
              alt={article.title}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
          </Link>
          <div className="absolute right-3 top-3">
            <BookmarkButton
              articleId={article.id}
              articleTitle={article.title}
              variant="overlay"
            />
          </div>
        </div>
        <div className="pt-4">
          <Link
            href={catHref}
            className="font-ui text-[13px] font-semibold uppercase tracking-wider text-[#504bdc] hover:text-black"
          >
            {article.category.name}
          </Link>
          <h3 className="mt-2 font-display text-xl font-extrabold leading-[1.2] text-black transition-colors group-hover:text-[#504bdc] sm:text-2xl">
            <Link href={href}>{article.title}</Link>
          </h3>
          <p className="mt-2.5 font-serif text-sm leading-[1.7] text-[#555555]">
            {article.excerpt}
          </p>
          {showMeta && (
            <div className="mt-3 flex items-center gap-2 font-ui text-xs text-[#777777]">
              <Link
                href={`/author/${article.author.slug}`}
                className="font-semibold text-black hover:text-[#504bdc]"
              >
                {!hasNamedByline(article.author) && "By "}{authorName}
              </Link>
              <span>·</span>
              <span>{formatPublishDate(article.published_at)}</span>
            </div>
          )}
        </div>
      </article>
    );
  }

  if (variant === "horizontal") {
    return (
      <article className="group grid grid-cols-1 gap-4 border-b border-[#eaeaea] pb-6 sm:grid-cols-12 sm:gap-6">
        <div className="relative aspect-[16/10] overflow-hidden bg-[#f4f4f4] sm:col-span-5">
          <Link href={href} className="block h-full w-full">
            <ArticleImage
              src={article.featured_image}
              alt={article.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </Link>
          <div className="absolute right-2.5 top-2.5">
            <BookmarkButton
              articleId={article.id}
              articleTitle={article.title}
              variant="overlay"
            />
          </div>
        </div>
        <div className="flex flex-col justify-center sm:col-span-7">
          <div className="mb-1.5 flex items-center gap-2.5">
            <Link
              href={catHref}
              className="font-ui text-[12px] font-semibold uppercase tracking-wider text-[#504bdc] hover:text-black"
            >
              {article.category.name}
            </Link>
            <span className="text-xs text-[#cccccc]">•</span>
            <span className="font-ui text-xs text-[#777777]">
              {formatPublishDate(article.published_at)}
            </span>
          </div>
          <h3 className="font-display text-lg font-extrabold leading-[1.22] text-black transition-colors group-hover:text-[#504bdc] sm:text-xl">
            <Link href={href}>{article.title}</Link>
          </h3>
          <p className="mt-2 font-serif text-sm leading-[1.65] text-[#555555] line-clamp-2">
            {article.excerpt}
          </p>
          <div className="mt-3 font-ui text-xs text-[#777777]">
            By{" "}
            <Link
              href={`/author/${article.author.slug}`}
              className="font-semibold text-black hover:text-[#504bdc]"
            >
              {authorName}
            </Link>
          </div>
        </div>
      </article>
    );
  }

  // Default "standard" card
  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#f4f4f4]">
        <Link href={href} className="block h-full w-full">
          <ArticleImage
            src={article.featured_image}
            alt={article.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        </Link>
        <div className="absolute right-2.5 top-2.5">
          <BookmarkButton
            articleId={article.id}
            articleTitle={article.title}
            variant="overlay"
          />
        </div>
      </div>

      <div className="pt-3.5">
        <div className="mb-1.5 flex flex-wrap items-center gap-2">
          <Link
            href={catHref}
            className="font-ui text-[12px] font-semibold uppercase tracking-wider text-[#504bdc] hover:text-black"
          >
            {article.category.name}
          </Link>
          {showMeta && (
            <>
              <span className="text-[#cccccc]">·</span>
              <span className="font-ui text-[12px] text-[#777777]">
                {formatPublishDate(article.published_at)}
              </span>
              <span className="text-[#cccccc]">·</span>
              <Link href={`/author/${article.author.slug}`} className="font-ui text-[12px] font-semibold text-[#777777] hover:text-[#504bdc]">
                By {authorName}
              </Link>
            </>
          )}
        </div>

        <h3 className="font-display text-[17px] font-bold leading-[1.26] text-black transition-colors group-hover:text-[#504bdc] line-clamp-3">
          <Link href={href}>{article.title}</Link>
        </h3>

        {showExcerpt && (
          <p className="mt-2 font-serif text-[13.5px] leading-[1.65] text-[#555555] line-clamp-2">
            {article.excerpt}
          </p>
        )}
      </div>
    </article>
  );
}
