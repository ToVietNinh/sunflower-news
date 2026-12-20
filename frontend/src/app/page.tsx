import { absoluteURL, pageMetadata, SITE_TITLE, SITE_DESCRIPTION } from "@/lib/seo";
import React from "react";
import { fetchHomeAds, fetchHomeData } from "@/lib/api";
import { ArticleCard } from "@/components/shared/ArticleCard";
import { SectionHeader } from "@/components/home/SectionHeader";
import { TabbedFeed } from "@/components/home/TabbedFeed";
import { TopAuthorsSection } from "@/components/home/TopAuthorsSection";
import { AdCreative } from "@/components/shared/AdCreative";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const data = await fetchHomeData();
  return pageMetadata({
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    path: "/",
    image: data.hero_featured?.featured_image,
  });
}

export default async function HomePage() {
  const [data, ads] = await Promise.all([fetchHomeData(), fetchHomeAds()]);
  const topAuthors = data.top_authors;
  const placements = new Map(ads.map((ad) => [ad.slotId, ad]));
  const topAd = placements.get("home-top-leaderboard");
  const sidebarAd = placements.get("home-local-sidebar");
  const middleAd = placements.get("home-mid-billboard");
  const sectionAd = placements.get("home-pre-video-leaderboard");
  const bottomAd = placements.get("home-bottom-billboard");

  return (
    <div>
      <h1 className="sr-only">WonderBuzz365 — Latest news and stories</h1>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org", "@type": "WebSite", name: "WonderBuzz365", url: absoluteURL("/"),
      }).replace(/</g, "\\u003c") }} />
      {topAd && (
        <section className="border-b border-[#eaeaea] bg-[#fafafa] py-4">
          <div className="container-editorial">
            <AdCreative ad={topAd} variant="leaderboard" />
          </div>
        </section>
      )}

      {!data.hero_featured && (
        <p className="container-editorial py-14 font-serif text-[#666666]">No articles have been published yet.</p>
      )}
      {data.hero_featured && (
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
      )}

      {data.sections.map(({ category, articles }, index) => {
        const categorySidebar = index === 0 ? sidebarAd : undefined;
        return (
          <React.Fragment key={category.id}>
            <section className="border-t border-[#eaeaea] bg-white py-12 lg:py-16">
              <div className="container-editorial">
                <SectionHeader
                  title={category.name}
                  href={`/category/${encodeURIComponent(category.slug)}`}
                  subtitle={category.description}
                />
                <div className={categorySidebar ? "grid grid-cols-1 gap-10 lg:grid-cols-12" : ""}>
                  <div className={`grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 ${categorySidebar ? "lg:col-span-9" : ""}`}>
                    {articles.map((article) => (
                      <ArticleCard
                        key={article.id}
                        article={article}
                        variant="standard"
                        showExcerpt
                      />
                    ))}
                  </div>
                  {categorySidebar && (
                    <aside aria-label="Advertisement" className="lg:col-span-3">
                      <div className="lg:sticky lg:top-24">
                        <AdCreative ad={categorySidebar} variant="halfpage" />
                      </div>
                    </aside>
                  )}
                </div>
              </div>
            </section>

            {index === 0 && middleAd && (
              <section className="border-y border-[#eaeaea] bg-[#fafafa] py-7">
                <div className="container-editorial">
                  <AdCreative ad={middleAd} variant="billboard" />
                </div>
              </section>
            )}
            {index === 2 && sectionAd && (
              <section className="border-y border-[#eaeaea] bg-[#fafafa] py-5">
                <div className="container-editorial">
                  <AdCreative ad={sectionAd} variant="leaderboard" />
                </div>
              </section>
            )}
          </React.Fragment>
        );
      })}

      <TopAuthorsSection authors={topAuthors} />

      {bottomAd && (
        <section className="border-t border-[#eaeaea] bg-[#fafafa] py-7">
          <div className="container-editorial">
            <AdCreative ad={bottomAd} variant="billboard" />
          </div>
        </section>
      )}
    </div>
  );
}
