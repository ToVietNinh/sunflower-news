import React from "react";
import Link from "next/link";
import type { Article, HomeCategorySection, HomePageData } from "@/types/news";
import { ArticleCard } from "@/components/shared/ArticleCard";
import { ArticleImage } from "@/components/shared/ArticleImage";
import { SectionHeader } from "@/components/home/SectionHeader";
import { formatPublishDate } from "@/lib/api";
import { labelsFor } from "@/lib/i18n";

/** The main story, with its title over the picture. */
export function MainStory({ story }: { story: Article }) {
  const language = story.category.language;
  return (
    <article lang={language} className="group relative overflow-hidden bg-night">
      <ArticleImage
        src={story.featured_image}
        alt=""
        loading="eager"
        fetchPriority="high"
        className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-[1.02] sm:aspect-[2/1] sm:max-h-[640px]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 via-45% to-transparent" />
      <div className="container-editorial absolute inset-x-0 bottom-0 pb-6 text-white sm:pb-10">
        <Link
          href={`/category/${story.category.slug}`}
          className="relative z-10 inline-block rounded-full bg-brand px-3.5 py-1 font-ui text-xs font-semibold hover:bg-gold hover:text-black"
        >
          {story.category.name}
        </Link>
        <h2 className="mt-3 max-w-4xl text-balance font-display text-[28px] font-semibold leading-[1.2] sm:text-4xl lg:text-[44px]">
          <Link href={`/${story.slug}`} className="after:absolute after:inset-0">
            {story.title}
          </Link>
        </h2>
        <p className="mt-3 line-clamp-2 max-w-3xl font-serif text-base leading-relaxed text-white/85">{story.excerpt}</p>
      </div>
    </article>
  );
}

function SmallStory({ story }: { story: Article }) {
  return (
    <article lang={story.category.language} className="group grid grid-cols-[112px_1fr] gap-4 sm:grid-cols-[180px_1fr] sm:gap-5">
      <Link href={`/${story.slug}`} tabIndex={-1} aria-hidden="true" className="overflow-hidden bg-surface">
        <ArticleImage src={story.featured_image} alt="" className="aspect-square h-full w-full object-cover sm:aspect-[4/3]" />
      </Link>
      <div className="min-w-0 self-center">
        <Link href={`/category/${story.category.slug}`} className="font-ui text-xs font-semibold text-gold hover:text-white">
          {story.category.name}
        </Link>
        <h3 className="mt-1.5 line-clamp-3 font-display text-lg font-semibold leading-snug sm:text-xl">
          <Link href={`/${story.slug}`} className="hover:text-gold">{story.title}</Link>
        </h3>
      </div>
    </article>
  );
}

function Headline({ story }: { story: Article }) {
  const language = story.category.language;
  return (
    <li lang={language} className="border-t border-hairline pt-4">
      <p className="font-ui text-xs text-[#666666]">
        <Link href={`/category/${story.category.slug}`} className="font-semibold text-brand hover:text-black">
          {story.category.name}
        </Link>{" "}
        · {formatPublishDate(story.published_at, language)}
      </p>
      <h3 className="mt-1.5 line-clamp-3 font-display text-[19px] font-semibold leading-snug">
        <Link href={`/${story.slug}`} className="hover:text-brand">{story.title}</Link>
      </h3>
    </li>
  );
}

export function TopStories({ data }: { data: HomePageData }) {
  return (
    <>
      {data.recommended.length > 0 && (
        <section aria-label="More top stories" className="bg-night py-8 text-white">
          <div className="container-editorial grid gap-7 md:grid-cols-2 md:gap-10">
            {data.recommended.map((story) => <SmallStory key={story.id} story={story} />)}
          </div>
        </section>
      )}
      {data.latest.length > 0 && (
        <section aria-labelledby="latest-stories" className="container-editorial py-10 lg:py-14">
          <h2 id="latest-stories" className="font-display text-2xl font-bold sm:text-3xl">Latest stories</h2>
          <ul className="mt-6 grid gap-x-9 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.latest.map((story) => <Headline key={story.id} story={story} />)}
          </ul>
        </section>
      )}
    </>
  );
}

/** One language: a large story beside a list. Every second block is tinted and mirrored. */
export function LanguageBlock({ section, mirrored }: { section: HomeCategorySection; mirrored: boolean }) {
  const { category, articles: [first, ...others] } = section;
  return (
    <section className={`py-10 lg:py-14 ${mirrored ? "bg-blush" : "border-t border-hairline"}`}>
      <div className="container-editorial">
        <div lang={category.language}>
          <SectionHeader
            title={category.name}
            href={`/category/${category.slug}`}
            linkLabel={labelsFor(category.language).viewMore}
          />
        </div>
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <div className={mirrored ? "lg:order-2" : ""}>
            <ArticleCard article={first} variant="featured" />
          </div>
          <div>
            {others.map((story) => <ArticleCard key={story.id} article={story} variant="compact" />)}
          </div>
        </div>
      </div>
    </section>
  );
}
