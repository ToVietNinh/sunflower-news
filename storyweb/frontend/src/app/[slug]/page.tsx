import { absoluteURL, articleModifiedDate, metaDescription, pageMetadata, truncateText } from "@/lib/seo";
import { ArticleImage } from "@/components/shared/ArticleImage";
import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronRight, Eye } from "lucide-react";
import { fetchArticleAds, fetchArticleDetail, formatPublishDate, formatViews } from "@/lib/api";
import { getArticleAuthorName, hasNamedByline } from "@/lib/article-author";
import { AuthorAvatar } from "@/components/shared/AuthorAvatar";
import { ReadingProgressBar } from "@/components/article/ReadingProgressBar";
import { ShareBar } from "@/components/article/ShareBar";
import { ArticleBodyWithLightbox } from "@/components/article/ArticleBodyWithLightbox";
import { ViewTracker } from "@/components/article/ViewTracker";
import { BookmarkButton } from "@/components/shared/BookmarkButton";
import { ArticleCard } from "@/components/shared/ArticleCard";
import { AdCreative } from "@/components/shared/AdCreative";
import { byline, fill, labelsFor } from "@/lib/i18n";
import { SITE } from "@/lib/site";
import { SectionHeader } from "@/components/home/SectionHeader";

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
    language: article.category.language,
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

  const { article, related, trending, parts } = data;
  const language = article.category.language;
  const labels = labelsFor(language);
  const authorName = getArticleAuthorName(article.author);
  const authorLink = `/author/${article.author.slug}`;
  const modifiedDate = articleModifiedDate(article.published_at, article.modified_at);
  const placements = new Map(ads.map((ad) => [ad.slotId, ad]));
  const topAd = placements.get("article-top-leaderboard");
  const middleAd = placements.get("article-in-content-mid");
  const afterContentAd = placements.get("article-after-content");
  const sidebarTopAd = placements.get("article-sidebar-top");
  const sidebarStickyAd = placements.get("article-sidebar-sticky");
  const showSidebar = Boolean(sidebarTopAd || sidebarStickyAd || trending.length);
  const [firstHalfHtml, secondHalfHtml] = middleAd
    ? splitArticleHtmlForAd(article.content_html)
    : [article.content_html, ""];

  const storyURL = absoluteURL(`/${encodeURIComponent(article.slug)}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    genre: article.category.is_fiction ? "Fiction" : undefined,
    inLanguage: language,
    headline: article.title,
    description: metaDescription(article.excerpt, article.content_html),
    image: article.featured_image ? [absoluteURL(article.featured_image)] : undefined,
    mainEntityOfPage: storyURL,
    dateModified: modifiedDate,
    datePublished: article.published_at,
    author: hasNamedByline(article.author)
      ? { "@type": "Person", name: authorName, url: absoluteURL(`/author/${encodeURIComponent(article.author.slug)}`) }
      : { "@type": "Organization", name: authorName, url: absoluteURL("/") },
    publisher: { "@type": "Organization", name: SITE.name, url: absoluteURL("/") },
  };
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteURL("/") },
      { "@type": "ListItem", position: 2, name: article.category.name,
        item: absoluteURL(`/category/${encodeURIComponent(article.category.slug)}`) },
      { "@type": "ListItem", position: 3, name: article.title, item: storyURL },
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

      <article lang={language} className="bg-white">
        {topAd && (
          <div className="container-editorial py-4">
            <AdCreative ad={topAd} variant="leaderboard" />
          </div>
        )}

        <div className="container-editorial grid gap-x-12 gap-y-12 py-7 lg:grid-cols-12 lg:py-10">
          <div className={showSidebar ? "min-w-0 lg:col-span-8" : "mx-auto w-full max-w-3xl lg:col-span-12"}>
            <header>
              <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 font-ui text-sm text-[#666666]">
                <Link href="/" lang="en" className="hover:text-brand">Home</Link>
                <ChevronRight className="h-3.5 w-3.5" />
                <Link href={`/category/${article.category.slug}`} className="font-semibold text-brand hover:text-black">
                  {article.category.name}
                </Link>
              </nav>
              <h1 className="mt-4 text-balance font-display text-[32px] font-bold leading-[1.18] tracking-tight text-black sm:text-[44px]">
                {article.title}
              </h1>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <AuthorAvatar src={article.author.avatar_url} name={authorName} sizes="44px" className="h-11 w-11 text-base" />
                  <div className="font-ui text-sm text-[#666666]">
                    <Link href={authorLink} className="font-semibold text-black hover:text-brand">
                      {byline(language, authorName)}
                    </Link>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2">
                      <time dateTime={article.published_at}>{formatPublishDate(article.published_at, language)}</time>
                      {modifiedDate !== article.published_at && (
                        <span>
                          · {labels.updated} <time dateTime={modifiedDate}>{formatPublishDate(modifiedDate, language)}</time>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        · <Eye className="h-3.5 w-3.5" aria-label="Views" /> {formatViews(article.view_count)}
                      </span>
                    </div>
                  </div>
                </div>
                <BookmarkButton articleId={article.id} articleTitle={article.title} language={language} showLabel />
              </div>
            </header>

            {article.featured_image && (
              <figure className="mt-6">
                <ArticleImage
                  src={article.featured_image}
                  loading="eager"
                  fetchPriority="high"
                  alt={article.title}
                  className="aspect-[16/9] w-full bg-surface object-cover"
                />
                {article.image_caption && (
                  <figcaption className="mt-2.5 border-l-2 border-gold pl-3 font-ui text-sm text-[#666666]">
                    {article.image_caption}
                  </figcaption>
                )}
              </figure>
            )}

            {parts?.previous && (
              <p className="mt-7 border-l-4 border-brand bg-blush px-5 py-4 font-ui text-base leading-relaxed">
                {fill(labels.readPreviousPart, { part: parts.number, previous: parts.number - 1 })}{" "}
                <Link href={`/${parts.previous.slug}`} className="font-semibold text-brand underline underline-offset-4 hover:text-black">
                  {parts.previous.title}
                </Link>
              </p>
            )}
            {article.category.is_fiction && (
              <p className="mt-7 font-ui text-sm text-[#666666]">{labels.fiction}</p>
            )}

            <div className="mt-5">
              <ArticleBodyWithLightbox html={firstHalfHtml} />
              {middleAd && secondHalfHtml && (
                <div className="my-8 border-y border-hairline py-6">
                  <AdCreative ad={middleAd} variant="in-article" />
                </div>
              )}
              {secondHalfHtml && <ArticleBodyWithLightbox html={secondHalfHtml} />}
            </div>

            {parts?.next ? (
              <Link
                href={`/${parts.next.slug}`}
                className="group mt-9 flex items-center justify-between gap-5 bg-brand px-6 py-5 text-white transition-colors hover:bg-night"
              >
                <span className="min-w-0">
                  <span className="block font-display text-2xl font-bold sm:text-[28px]">
                    {fill(labels.readPart, { part: parts.number + 1 })}
                  </span>
                  <span className="mt-1 block font-ui text-[15px] text-white/85">{parts.next.title}</span>
                </span>
                <ArrowRight className="h-7 w-7 shrink-0 transition-transform group-hover:translate-x-1" />
              </Link>
            ) : related.length > 0 && (
              <p className="mt-9 border-t border-hairline pt-6 font-serif text-lg leading-[1.7] text-black">
                <strong>{labels.readNext}</strong>{" "}
                <Link href={`/${related[0].slug}`} className="font-semibold text-brand underline underline-offset-4 hover:text-black">
                  {related[0].title}
                </Link>
              </p>
            )}

            {afterContentAd && (
              <div className="mt-9 border-y border-hairline py-6">
                <AdCreative ad={afterContentAd} variant="in-article" />
              </div>
            )}

            <div className="mt-9 space-y-6 border-t border-hairline pt-6">
              <ShareBar title={article.title} slug={article.slug} language={language} />
              {article.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 font-ui text-sm">
                  <span className="mr-1 font-semibold text-[#666666]">{labels.topics}</span>
                  {article.tags.map((tag) => (
                    <Link key={tag.slug} href={`/tag/${tag.slug}`} className="rounded-full bg-surface px-3.5 py-1.5 hover:bg-brand hover:text-white">
                      {tag.name}
                    </Link>
                  ))}
                </div>
              )}
              <div className="flex items-start gap-5 bg-blush p-5 sm:p-6">
                <AuthorAvatar src={article.author.avatar_url} name={authorName} sizes="64px" className="h-16 w-16 text-2xl" />
                <div className="min-w-0">
                  <h2 className="font-display text-xl font-bold">
                    <Link href={authorLink} className="hover:text-brand">{authorName}</Link>
                  </h2>
                  {article.author.bio && <p className="mt-1.5 font-serif text-[15px] leading-relaxed text-[#444444]">{article.author.bio}</p>}
                  <Link href={authorLink} className="mt-2 inline-block font-ui text-sm font-semibold text-brand underline underline-offset-4 hover:text-black">
                    {fill(labels.allStoriesBy, { name: authorName })}
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {showSidebar && (
            <aside className="space-y-9 lg:col-span-4">
              {sidebarTopAd && <AdCreative ad={sidebarTopAd} variant="rectangle" />}
              {trending.length > 0 && (
                <div>
                  <h2 className="border-b-2 border-brand pb-3 font-display text-xl font-bold">{labels.trending}</h2>
                  <ol className="divide-y divide-hairline">
                    {trending.map((item, index) => (
                      <li key={item.id}>
                        <Link href={`/${item.slug}`} className="group flex items-start gap-4 py-4">
                          <span className="w-6 shrink-0 font-display text-2xl font-bold leading-none text-gold">{index + 1}</span>
                          <span className="line-clamp-3 font-display text-base font-semibold leading-snug group-hover:text-brand">
                            {item.title}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              {sidebarStickyAd && (
                <div className="lg:sticky lg:top-32">
                  <AdCreative ad={sidebarStickyAd} variant="halfpage" />
                </div>
              )}
            </aside>
          )}
        </div>

        {related.length > 0 && (
          <section className="bg-surface py-10 lg:py-14">
            <div className="container-editorial">
              <SectionHeader
                title={labels.alsoLike}
                href={`/category/${article.category.slug}`}
                linkLabel={labels.exploreSection}
              />
              <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4">
                {related.map((story) => <ArticleCard key={story.id} article={story} />)}
              </div>
            </div>
          </section>
        )}
      </article>
    </>
  );
}
