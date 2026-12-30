import React from "react";
import { fetchHomeAds, fetchHomeData } from "@/lib/api";
import { absoluteURL, pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { AdCreative } from "@/components/shared/AdCreative";
import { LanguageBlock, MainStory, TopStories } from "@/components/home/StoryHome";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const data = await fetchHomeData();
  return pageMetadata({
    title: SITE.title,
    description: SITE.description,
    path: "/",
    image: data.hero_featured?.featured_image,
  });
}

export default async function HomePage() {
  const [data, ads] = await Promise.all([fetchHomeData(), fetchHomeAds()]);
  const placements = new Map(ads.map((ad) => [ad.slotId, ad]));
  const topAd = placements.get("home-top-leaderboard");
  const middleAd = placements.get("home-mid-billboard");
  const bottomAd = placements.get("home-bottom-billboard");

  return (
    <div>
      <h1 className="sr-only">{SITE.title}</h1>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org", "@type": "WebSite", name: SITE.name, url: absoluteURL("/"),
          }).replace(/</g, "\\u003c"),
        }}
      />
      {topAd && (
        <div className="container-editorial py-4">
          <AdCreative ad={topAd} variant="leaderboard" />
        </div>
      )}
      {data.hero_featured ? (
        <MainStory story={data.hero_featured} />
      ) : (
        <p className="container-editorial py-14 font-serif text-[#666666]">No stories have been published yet.</p>
      )}
      <TopStories data={data} />
      {data.sections.map((section, index) => (
        <React.Fragment key={section.category.id}>
          <LanguageBlock section={section} mirrored={index % 2 === 0} />
          {index === 0 && middleAd && (
            <div className="container-editorial py-7">
              <AdCreative ad={middleAd} variant="billboard" />
            </div>
          )}
        </React.Fragment>
      ))}
      {bottomAd && (
        <div className="container-editorial border-t border-hairline py-7">
          <AdCreative ad={bottomAd} variant="billboard" />
        </div>
      )}
    </div>
  );
}
