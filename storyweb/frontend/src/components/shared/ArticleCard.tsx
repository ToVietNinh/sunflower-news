import { ArticleImage } from "./ArticleImage";
import React from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import type { Article } from "@/types/news";
import { formatPublishDate } from "@/lib/api";
import { getArticleAuthorName } from "@/lib/article-author";
import { byline } from "@/lib/i18n";
import { BookmarkButton } from "./BookmarkButton";

interface ArticleCardProps {
  article: Article;
  variant?: "featured" | "standard" | "compact" | "horizontal";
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
  const language = article.category.language;
  const author = byline(language, getArticleAuthorName(article.author));

  if (variant === "compact") {
    return (
      <article lang={language} className="group flex items-center gap-4 border-b border-[#eaeaea] py-4 first:pt-0 last:border-b-0 last:pb-0">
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
          <h3 className="font-display text-[17px] font-bold leading-[1.28] text-black transition-colors group-hover:text-brand line-clamp-3 sm:text-lg">
            <Link href={href}>{article.title}</Link>
          </h3>
          {showMeta && (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 font-ui text-[11px] text-[#777777]">
              <Link href={`/author/${article.author.slug}`} className="font-semibold hover:text-brand">
                {author}
              </Link>
              <span>·</span>
              {formatPublishDate(article.published_at, language)}
            </div>
          )}
        </div>
      </article>
    );
  }

  if (variant === "featured") {
    return (
      <article lang={language} className="group flex h-full flex-col">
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
          <h3 className="font-display text-xl font-extrabold leading-[1.2] text-black transition-colors group-hover:text-brand sm:text-2xl">
            <Link href={href}>{article.title}</Link>
          </h3>
          <p className="mt-2.5 font-serif text-sm leading-[1.7] text-[#555555]">
            {article.excerpt}
          </p>
          {showMeta && (
            <div className="mt-3 flex items-center gap-2 font-ui text-xs text-[#777777]">
              <Link
                href={`/author/${article.author.slug}`}
                className="font-semibold text-black hover:text-brand"
              >
                {author}
              </Link>
              <span>·</span>
              <span>{formatPublishDate(article.published_at, language)}</span>
            </div>
          )}
        </div>
      </article>
    );
  }

  if (variant === "horizontal") {
    return (
      <article lang={language} className="group grid grid-cols-1 gap-4 border-b border-[#eaeaea] pb-6 sm:grid-cols-12 sm:gap-6">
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
              className="font-ui text-[12px] font-semibold uppercase tracking-wider text-brand hover:text-black"
            >
              {article.category.name}
            </Link>
            <span className="text-xs text-[#cccccc]">•</span>
            <span className="font-ui text-xs text-[#777777]">
              {formatPublishDate(article.published_at, language)}
            </span>
          </div>
          <h3 className="font-display text-lg font-extrabold leading-[1.22] text-black transition-colors group-hover:text-brand sm:text-xl">
            <Link href={href}>{article.title}</Link>
          </h3>
          <p className="mt-2 font-serif text-sm leading-[1.65] text-[#555555] line-clamp-2">
            {article.excerpt}
          </p>
          <div className="mt-3 font-ui text-xs text-[#777777]">
            <Link
              href={`/author/${article.author.slug}`}
              className="font-semibold text-black hover:text-brand"
            >
              {author}
            </Link>
          </div>
        </div>
      </article>
    );
  }

  // Default "standard" card
  return (
    <article lang={language} className="group flex flex-col">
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
            className="font-ui text-[12px] font-semibold uppercase tracking-wider text-brand hover:text-black"
          >
            {article.category.name}
          </Link>
          {showMeta && (
            <>
              <span className="text-[#cccccc]">·</span>
              <span className="font-ui text-[12px] text-[#777777]">
                {formatPublishDate(article.published_at, language)}
              </span>
              <span className="text-[#cccccc]">·</span>
              <Link href={`/author/${article.author.slug}`} className="font-ui text-[12px] font-semibold text-[#777777] hover:text-brand">
                {author}
              </Link>
            </>
          )}
        </div>

        <h3 className="font-display text-[17px] font-bold leading-[1.26] text-black transition-colors group-hover:text-brand line-clamp-3">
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
