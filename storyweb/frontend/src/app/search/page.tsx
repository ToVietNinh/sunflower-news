import { SITE } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";
import { SearchResultsClient } from "@/components/search/SearchResultsClient";
import { fetchPageAds } from "@/lib/api";

export const metadata = pageMetadata({
  title: "Search",
  description: `Search ${SITE.name} for short stories in several languages.`,
  path: "/search",
  noindex: true,
});

export default async function SearchPage() {
  const ads = await fetchPageAds("Search");
  return <SearchResultsClient ads={ads} />;
}
