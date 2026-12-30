import { absoluteURL, articleModifiedDate, metaDescription, pageMetadata, truncateText } from "@/lib/seo";
import { ArticleImage } from "@/components/shared/ArticleImage";
import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChevronRight, Eye, Play } from "lucide-react";
import { fetchArticleAds, fetchArticleDetail, formatPublishDate, formatViews } from "@/lib/api";
import { getArticleAuthorName, getAuthorRoleLabel, hasNamedByline } from "@/lib/article-author";
import { AuthorAvatar } from "@/components/shared/AuthorAvatar";
import { ReadingProgressBar } from "@/components/article/ReadingProgressBar";
import { StickyShareBar } from "@/components/article/StickyShareBar";
import { ArticleBodyWithLightbox } from "@/components/article/ArticleBodyWithLightbox";
import { ViewTracker } from "@/components/article/ViewTracker";
import { BookmarkButton } from "@/components/shared/BookmarkButton";
import { ArticleCard } from "@/components/shared/ArticleCard";
import { AdCreative } from "@/components/shared/AdCreative";
import { SectionHeader } from "@/components/home/SectionHeader";

// Stories in these sections are invented, so they are labelled and not marked up as news.
const FICTION_CATEGORIES = ["drama-story", "military-story"];

export const dynamic = "force-dynamic";

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await fetchArticleDetail(slug);
  if (!data) notFound();

  const { article } = data;
  const metadata = pageMetadata({
    title: article.seoTitle?.trim() || truncateText(article.title, 59),
    description: metaDescription(article.excerpt, article.content_html),
    path: `/${encodeURIComponent(article.slug)}`, image: article.featured_image, article: true,
  });
  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      type: "article",
      publishedTime: article.published_at,
      modifiedTime: articleModifiedDate(article.published_at, article.modified_at),
      authors: [getArticleAuthorName(article.author)],
    },
  };
}

/** Splits article HTML roughly in half (right before the second <h2>) so an In-Article ad can sit naturally inside long-form reading flow. */
function splitArticleHtmlForAd(html: string): [string, string] {
  const matches = [...html.matchAll(/<h2\b/gi)];
  if (matches.length >= 2 && matches[1].index !== undefined) {
    return [html.slice(0, matches[1].index), html.slice(matches[1].index)];
  }
  return [html, ""];
}

export default async function ArticleDetailPage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const [data, ads] = await Promise.all([fetchArticleDetail(slug), fetchArticleAds()]);

  if (!data) {
    notFound();
  }

  const { article, related, trending } = data;
  const authorName = getArticleAuthorName(article.author);
  const modifiedDate = articleModifiedDate(article.published_at, article.modified_at);
  const placements = new Map(ads.map((ad) => [ad.slotId, ad]));
  const topAd = placements.get("article-top-leaderboard");
  const middleAd = placements.get("article-in-content-mid");
  const afterContentAd = placements.get("article-after-content");
  const sidebarTopAd = placements.get("article-sidebar-top");
  const sidebarStickyAd = placements.get("article-sidebar-sticky");
  const hasSidebarAds = Boolean(sidebarTopAd || sidebarStickyAd);
  const showSidebar = hasSidebarAds || trending.length > 0;
  const [firstHalfHtml, secondHalfHtml] = middleAd
    ? splitArticleHtmlForAd(article.content_html)
    : [article.content_html, ""];

  const isFiction = FICTION_CATEGORIES.includes(article.category.slug);
  const nextStory = isFiction ? related[0] : undefined;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": isFiction ? "Article" : "NewsArticle",
    genre: isFiction ? "Fiction" : undefined,
    headline: article.title,
    description: metaDescription(article.excerpt, article.content_html),
    image: article.featured_image ? [absoluteURL(article.featured_image)] : undefined,
    mainEntityOfPage: absoluteURL(`/${encodeURIComponent(article.slug)}`),
    dateModified: articleModifiedDate(article.published_at, article.modified_at),
    datePublished: article.published_at,
    author: {
      "@type": !hasNamedByline(article.author) ? "Organization" : "Person",
      name: authorName,
      url: absoluteURL(!hasNamedByline(article.author) ? "/" : `/author/${encodeURIComponent(article.author.slug)}`),
    },
    publisher: {
      "@type": "Organization",
      name: "WonderBuzz365",
      url: absoluteURL("/"),
    },
  };

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteURL("/") },
      { "@type": "ListItem", position: 2, name: article.category.name,
        item: absoluteURL(`/category/${encodeURIComponent(article.category.slug)}`) },
      { "@type": "ListItem", position: 3, name: article.title,
        item: absoluteURL(`/${encodeURIComponent(article.slug)}`) },
    ],
  };

  return (
    <>
      <ViewTracker slug={article.slug} />
      <ReadingProgressBar />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([jsonLd, breadcrumb]).replace(/</g, "\\u003c") }}
      />

      <article className="bg-white">
        {topAd && (
          <div className="border-b border-[#eaeaea] bg-[#fafafa] py-4">
            <div className="container-editorial">
              <AdCreative ad={topAd} variant="leaderboard" />
            </div>
          </div>
        )}

        {/* ROW 1: SPLIT HERO HEADER (6-6) */}
        <header className="border-b border-[#eaeaea] bg-[#fafafa] py-8 lg:py-12">
          <div className="container-editorial">
            <nav
              aria-label="Breadcrumb"
              className="mb-6 flex flex-wrap items-center gap-1.5 font-ui text-xs text-[#777777]"
            >
              <Link href="/" className="hover:text-[#504bdc]">
                Home
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <Link
                href={`/category/${article.category.slug}`}
                className="font-semibold text-[#504bdc] hover:text-black"
              >
                {article.category.name}
              </Link>
            </nav>

            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
              {/* Left 6 Cols */}
              <div className="lg:col-span-6">
                <div className="mb-3 flex flex-wrap items-center gap-2.5">
                  <Link
                    href={`/category/${article.category.slug}`}
                    className="font-ui text-xs font-bold uppercase tracking-widest text-[#504bdc] hover:text-black"
                  >
                    {article.category.name}
                  </Link>
                  {article.format === "video" && (
                    <span className="inline-flex items-center gap-1 bg-black px-2.5 py-0.5 font-ui text-[11px] font-bold uppercase tracking-wider text-[#e4a41e]">
                      <Play className="h-3 w-3 fill-current" /> Video {article.video_duration}
                    </span>
                  )}
                </div>

                <h1 className="font-display text-3xl font-black leading-[1.16] tracking-tight text-black sm:text-4xl lg:text-[44px]">
                  {article.title}
                </h1>

                <p className="mt-4 font-serif text-base leading-[1.75] text-[#444444] sm:text-lg">
                  {article.excerpt}
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#e5e5e5] pt-5">
                  <div className="flex items-center gap-3">
                    <Link href={`/author/${article.author.slug}`}>
                      <AuthorAvatar src={article.author.avatar_url} name={authorName} sizes="48px" className="h-11 w-11 text-base" />
                    </Link>
                    <div>
                      <Link
                        href={`/author/${article.author.slug}`}
                        className="font-display text-sm font-bold text-black hover:text-[#504bdc]"
                      >
                        {!hasNamedByline(article.author) && "By "}{authorName}
                      </Link>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 font-ui text-xs text-[#777777]">
                        <time dateTime={article.published_at}>{formatPublishDate(article.published_at)}</time>
                        {modifiedDate !== article.published_at && (
                          <span>· Updated <time dateTime={modifiedDate}>{formatPublishDate(modifiedDate)}</time></span>
                        )}
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3 w-3" /> {formatViews(article.view_count)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <BookmarkButton
                    articleId={article.id}
                    articleTitle={article.title}
                    showLabel
                  />
                </div>
              </div>

              {/* Right 6 Cols */}
              <div className="lg:col-span-6">
                <figure>
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#eaeaea]">
                    <ArticleImage
                      src={article.featured_image}
                      loading="eager"
                      fetchPriority="high"
                      sizes="(max-width: 1023px) calc(100vw - 32px), 600px"
                      alt={article.title}
                      className="h-full w-full object-cover"
                    />
                    {article.format === "video" && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/35">
                        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#e4a41e] text-black shadow-2xl">
                          <Play className="ml-1 h-7 w-7 fill-current" />
                        </span>
                      </div>
                    )}
                  </div>
                  {article.image_caption && (
                    <figcaption className="mt-2.5 border-l-2 border-[#e4a41e] pl-3 font-ui text-xs text-[#777777]">
                      {article.image_caption}
                    </figcaption>
                  )}
                </figure>
              </div>
            </div>
          </div>
        </header>

        {/* ROW 2: 3-COLUMN EDITORIAL BODY WITH IN-ARTICLE & STICKY SIDEBAR ADS */}
        <section className="py-10 lg:py-14">
          <div className="container-editorial">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-10">
              {/* Left Sticky Vertical Share Column */}
              <aside className="order-2 lg:order-1 lg:col-span-2">
                <StickyShareBar title={article.title} slug={article.slug} />
              </aside>

              {/* Center Reading Column */}
              <div className={`order-1 lg:order-2 ${hasSidebarAds ? "lg:col-span-7" : "mx-auto w-full max-w-4xl lg:col-span-10"}`}>
                {isFiction && (
                  <p className="mb-6 font-ui text-sm text-[#666666]">This is a work of fiction.</p>
                )}
                <ArticleBodyWithLightbox html={firstHalfHtml} />

                {middleAd && secondHalfHtml && (
                  <div className="my-8 border-y border-[#eaeaea] bg-[#fafafa] px-4 py-6">
                    <AdCreative ad={middleAd} variant="in-article" />
                  </div>
                )}

                {secondHalfHtml && <ArticleBodyWithLightbox html={secondHalfHtml} />}

                {nextStory && (
                  <p className="mt-8 border-t border-[#eaeaea] pt-6 font-serif text-lg leading-[1.7] text-black">
                    <strong>Read next:</strong>{" "}
                    <Link
                      href={`/${nextStory.slug}`}
                      className="font-semibold text-[#504bdc] underline underline-offset-4 hover:text-black"
                    >
                      {nextStory.title}
                    </Link>
                  </p>
                )}

                {afterContentAd && (
                  <div className="mt-8 border-y border-[#eaeaea] bg-[#fafafa] px-4 py-6">
                    <AdCreative ad={afterContentAd} variant="in-article" />
                  </div>
                )}

                {/* Tags Row */}
                {article.tags.length > 0 && (
                  <div className="mt-8 flex flex-wrap items-center gap-2 pt-2">
                    <span className="mr-2 font-ui text-xs font-bold uppercase tracking-widest text-[#777777]">
                      Topics:
                    </span>
                    {article.tags.map((tag) => (
                      <Link
                        key={tag.slug}
                        href={`/tag/${tag.slug}`}
                        className="border border-[#eaeaea] bg-[#f4f4f4] px-3 py-1 font-ui text-xs font-semibold text-black transition-colors hover:border-[#504bdc] hover:bg-[#504bdc] hover:text-white"
                      >
                        #{tag.name}
                      </Link>
                    ))}
                  </div>
                )}

                {/* Author Bio Box */}
                <div className="mt-10 flex flex-col gap-5 border-l-4 border-[#504bdc] bg-[#f4f4f4] p-6 sm:flex-row sm:items-start">
                  <Link href={`/author/${article.author.slug}`} className="shrink-0">
                    <AuthorAvatar src={article.author.avatar_url} name={authorName} sizes="80px" className="h-20 w-20 text-3xl" />
                  </Link>
                  <div>
                    <span className="font-ui text-[11px] font-bold uppercase tracking-widest text-[#504bdc]">
                      {getAuthorRoleLabel(article.author)}
                    </span>
                    <h3 className="mt-0.5 font-display text-xl font-black text-black">
                      <Link
                        href={`/author/${article.author.slug}`}
                        className="hover:text-[#504bdc]"
                      >
                        {authorName}
                      </Link>
                    </h3>
                    <p className="mt-2 font-serif text-sm leading-[1.7] text-[#444444]">
                      {article.author.bio}
                    </p>
                    <Link
                      href={`/author/${article.author.slug}`}
                      className="mt-3 inline-block font-ui text-xs font-bold uppercase tracking-wider text-black underline underline-offset-4 hover:text-[#504bdc]"
                    >
                      All stories by {authorName} →
                    </Link>
                  </div>
                </div>
              </div>

              {showSidebar && (
                <aside className={`order-3 ${hasSidebarAds ? "lg:col-span-3" : "lg:col-span-10 lg:col-start-3"}`}>
                  <div className="space-y-8">
                    {sidebarTopAd && <AdCreative ad={sidebarTopAd} variant="rectangle" />}

                    {trending.length > 0 && (
                      <div className="border-t-2 border-black pt-4">
                        <h3 className="font-display text-base font-black uppercase tracking-wider text-black">
                          Trending Now
                        </h3>
                        <div className={hasSidebarAds
                          ? "mt-4 divide-y divide-[#eaeaea]"
                          : "mt-4 grid grid-cols-1 gap-x-6 sm:grid-cols-2 lg:grid-cols-3"}>
                          {trending.map((item, idx) => (
                            <Link
                              key={item.id}
                              href={`/${item.slug}`}
                              className="group flex items-start gap-3.5 py-3.5"
                            >
                              <span className="font-display text-2xl font-black leading-none text-[#e4a41e]">
                                {String(idx + 1).padStart(2, "0")}
                              </span>
                              <div>
                                <span className="font-ui text-[11px] font-bold uppercase tracking-wider text-[#504bdc]">
                                  {item.category.name}
                                </span>
                                <h4 className="mt-0.5 font-display text-sm font-bold leading-snug text-black transition-colors group-hover:text-[#504bdc] line-clamp-2">
                                  {item.title}
                                </h4>
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {sidebarStickyAd && (
                      <div className="lg:sticky lg:top-24">
                        <AdCreative ad={sidebarStickyAd} variant="halfpage" />
                      </div>
                    )}
                  </div>
                </aside>
              )}
            </div>
          </div>
        </section>

        {/* ROW 3: FULL-WIDTH RELATED STORIES */}
        {related.length > 0 && (
          <section className="border-t border-[#eaeaea] bg-[#fafafa] py-12 lg:py-16">
            <div className="container-editorial">
              <SectionHeader
                title="You May Also Like"
                href={`/category/${article.category.slug}`}
                linkLabel="Explore section"
              />
              <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4">
                {related.map((rel) => (
                  <ArticleCard key={rel.id} article={rel} variant="standard" />
                ))}
              </div>
            </div>
          </section>
        )}
      </article>
    </>
  );
}
