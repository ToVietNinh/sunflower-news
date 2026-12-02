import React from "react";
import { fetchHomeData, fetchTopAuthors } from "@/lib/api";
import { ArticleCard } from "@/components/shared/ArticleCard";
import { SectionHeader } from "@/components/home/SectionHeader";
import { TabbedFeed } from "@/components/home/TabbedFeed";
import { TopAuthorsSection } from "@/components/home/TopAuthorsSection";
import { AdSlot } from "@/components/shared/AdSlot";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await fetchHomeData();
  const topAuthors = data.top_authors?.length ? data.top_authors : await fetchTopAuthors();

  return (
    <div>
      {/* TOP LEADERBOARD AD SLOT (970x90 Desktop / 320x100 Mobile) */}
      <section className="border-b border-[#eaeaea] bg-[#fafafa] py-4">
        <div className="container-editorial">
          <AdSlot slotId="home-top-leaderboard" variant="leaderboard" />
        </div>
      </section>

      {/* 1. HERO SPLIT SECTION (7-5: Featured Story + Tabbed Latest/Recommended) */}
      <section className="border-b border-[#eaeaea] bg-white py-8 lg:py-12">
        <div className="container-editorial">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7">
              <ArticleCard article={data.hero_featured} variant="hero" />
            </div>
            <div className="lg:col-span-5 lg:border-l lg:border-[#eaeaea] lg:pl-10">
              <TabbedFeed latest={data.latest} recommended={data.recommended} />
            </div>
          </div>
        </div>
      </section>

      {/* 2. LOCAL NEWS SECTION (9-3 Layout with Sticky Sidebar Ad on Desktop) */}
      <section className="bg-white py-12 lg:py-16">
        <div className="container-editorial">
          <SectionHeader
            title="Local News"
            href="/category/local-news"
            subtitle="Ground-level reporting from neighborhoods, city halls, and regional corridors."
          />
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:col-span-9 lg:grid-cols-3">
              {data.local_news.map((article) => (
                <ArticleCard
                  key={article.id}
                  article={article}
                  variant="standard"
                  showExcerpt
                />
              ))}
            </div>
            <aside className="lg:col-span-3">
              <div className="lg:sticky lg:top-24">
                <AdSlot slotId="home-local-sidebar" variant="halfpage" />
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* MID-PAGE BILLBOARD AD SLOT (970x250 Desktop / 300x250 Mobile) */}
      <section className="border-y border-[#eaeaea] bg-[#fafafa] py-7">
        <div className="container-editorial">
          <AdSlot slotId="home-mid-billboard" variant="billboard" />
        </div>
      </section>

      {/* 3. EDUCATION SECTION (Asymmetric 6-6 Split: 1 Featured + 4 Stacked) */}
      <section className="bg-white py-12 lg:py-16">
        <div className="container-editorial">
          <SectionHeader
            title="Education"
            href="/category/education"
            subtitle="Classrooms, universities, public libraries, and the future of learning."
          />
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {data.education[0] && (
              <div className="lg:col-span-6">
                <ArticleCard article={data.education[0]} variant="featured" />
              </div>
            )}
            <div className="flex flex-col lg:col-span-6 lg:border-l lg:border-[#eaeaea] lg:pl-10">
              {data.education.slice(1, 5).map((article) => (
                <ArticleCard key={article.id} article={article} variant="compact" />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. INNOVATION SECTION (2 Featured Top + 3 Standard Bottom) */}
      <section className="border-t border-[#eaeaea] bg-white py-12 lg:py-16">
        <div className="container-editorial">
          <SectionHeader
            title="Innovation"
            href="/category/innovation"
            subtitle="Clean energy, practical AI, resilient architecture, and durable engineering."
          />
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {data.innovation.slice(0, 2).map((article) => (
              <ArticleCard key={article.id} article={article} variant="featured" />
            ))}
          </div>
          {data.innovation.length > 2 && (
            <div className="mt-10 grid grid-cols-1 gap-7 border-t border-[#eaeaea] pt-10 sm:grid-cols-2 lg:grid-cols-3">
              {data.innovation.slice(2, 5).map((article) => (
                <ArticleCard key={article.id} article={article} variant="standard" showExcerpt />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* PRE-VIDEO LEADERBOARD AD SLOT */}
      <section className="border-t border-[#eaeaea] bg-[#fafafa] py-5">
        <div className="container-editorial">
          <AdSlot slotId="home-pre-video-leaderboard" variant="leaderboard" />
        </div>
      </section>

      {/* 6. LATEST VIDEOS CINEMA STRIP (Solid Black #000000) */}
      <section className="bg-black py-14 text-white lg:py-16">
        <div className="container-editorial">
          <SectionHeader
            title="Latest Videos"
            href="/category/videos"
            linkLabel="Watch all"
            dark
            subtitle="Short documentaries, field dispatches, and intimate studio conversations."
          />
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {data.latest_videos.map((article) => (
              <ArticleCard key={article.id} article={article} variant="video" />
            ))}
          </div>
        </div>
      </section>

      {/* 7. FOOD & TRAVEL SECTION (Reversed Asymmetric 6-6 Split) */}
      <section className="bg-white py-12 lg:py-16">
        <div className="container-editorial">
          <SectionHeader
            title="Food & Travel"
            href="/category/food-travel"
            subtitle="Independent bakeries, slow rail journeys, night markets, and coastal trails."
          />
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="order-2 flex flex-col lg:order-1 lg:col-span-6 lg:border-r lg:border-[#eaeaea] lg:pr-10">
              {data.food_travel.slice(1, 5).map((article) => (
                <ArticleCard key={article.id} article={article} variant="compact" />
              ))}
            </div>
            {data.food_travel[0] && (
              <div className="order-1 lg:order-2 lg:col-span-6">
                <ArticleCard article={data.food_travel[0]} variant="featured" />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 8. TOP AUTHORS SHOWCASE (Most-Favorited Writers) */}
      <TopAuthorsSection authors={topAuthors} />

      {/* BOTTOM BILLBOARD AD SLOT */}
      <section className="border-t border-[#eaeaea] bg-[#fafafa] py-7">
        <div className="container-editorial">
          <AdSlot slotId="home-bottom-billboard" variant="billboard" />
        </div>
      </section>
    </div>
  );
}
