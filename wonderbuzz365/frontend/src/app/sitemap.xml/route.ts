import { getSiteURL } from "@/lib/seo";
import { fetchSitemapPage, sitemapXML, sitemapUnavailable } from "@/lib/sitemap";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const site = getSiteURL();
    if (!site) return sitemapUnavailable();
    const { meta } = await fetchSitemapPage(1);
    const pages = Array.from({ length: Math.max(1, meta.total_pages) }, (_, index) => ({
      loc: new URL(`/sitemaps/${index + 1}.xml`, site).href,
    }));
    return sitemapXML("sitemapindex", pages);
  } catch {
    return sitemapUnavailable();
  }
}
