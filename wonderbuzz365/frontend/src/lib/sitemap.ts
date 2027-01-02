import "server-only";
import { INTERNAL_API_URL } from "./http";

export async function fetchSitemapPage(page: number) {
  const response = await fetch(`${INTERNAL_API_URL}/api/v1/sitemap?page=${page}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Sitemap API unavailable");
  return response.json() as Promise<{
    data: string[];
    meta: { total_pages: number; lastmod?: Record<string, string> };
  }>;
}

function escapeXML(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}

export function sitemapXML(type: "sitemapindex" | "urlset", urls: { loc: string; lastmod?: string }[]) {
  const tag = type === "sitemapindex" ? "sitemap" : "url";
  const entries = urls.map(({ loc, lastmod }) => {
    const modified = lastmod ? `<lastmod>${escapeXML(lastmod)}</lastmod>` : "";
    return `<${tag}><loc>${escapeXML(loc)}</loc>${modified}</${tag}>`;
  }).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><${type} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</${type}>`, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=300" },
  });
}

export function sitemapUnavailable() {
  return new Response("Sitemap temporarily unavailable", { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "60" } });
}
