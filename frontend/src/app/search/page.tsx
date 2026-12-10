import { SearchResultsClient } from "@/components/search/SearchResultsClient";
import { fetchPageAds } from "@/lib/api";

export default async function SearchPage() {
  const ads = await fetchPageAds("Search");
  return <SearchResultsClient ads={ads} />;
}
