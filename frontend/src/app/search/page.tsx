import { pageMetadata } from "@/lib/seo";
import { SearchResultsClient } from "@/components/search/SearchResultsClient";
import { fetchPageAds } from "@/lib/api";

export const metadata = pageMetadata({
  title: "Search",
  description: "Search WonderBuzz365 for stories about everyday life, family and relationships, and for articles about animals, finance, technology and more.",
  path: "/search",
  noindex: true,
});

export default async function SearchPage() {
  const ads = await fetchPageAds("Search");
  return <SearchResultsClient ads={ads} />;
}
