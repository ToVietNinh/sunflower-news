import { getSiteURL } from "@/lib/seo";
import { fetchSitemapPage, sitemapXML, sitemapUnavailable } from "@/lib/sitemap";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d{0,4}\.xml$/.test(id)) return new Response("Not found", { status: 404 });
  try {
    const site = getSiteURL();
    if (!site) return sitemapUnavailable();
    const page = Number.parseInt(id, 10);
    const { data, meta } = await fetchSitemapPage(page);
    if (page > Math.max(1, meta.total_pages)) return new Response("Not found", { status: 404 });
    const paths = page === 1 ? ["/", "/authors", "/newsletter", ...data] : data;
    return sitemapXML("urlset", paths.map((path) => ({
      loc: new URL(path, site).href,
      lastmod: meta.lastmod?.[path],
    })));
  } catch {
    return sitemapUnavailable();
  }
}
