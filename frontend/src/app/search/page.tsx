import { pageMetadata } from "@/lib/seo";
import { SearchResultsClient } from "@/components/search/SearchResultsClient";
import { fetchPageAds } from "@/lib/api";

export const metadata = pageMetadata({
  title: "Search",
  description: "Search WonderBuzz365 for independent reporting, stories and perspectives on local news, education, culture, innovation, food, travel and the topics you follow.",
  path: "/search",
  noindex: true,
});

export default async function SearchPage() {
  const ads = await fetchPageAds("Search");
  return <SearchResultsClient ads={ads} />;
}
