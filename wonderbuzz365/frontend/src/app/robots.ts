import type { MetadataRoute } from "next";
import { getSiteURL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const site = getSiteURL();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // HTML pages must remain crawlable for Google to see their noindex metadata.
      // Avoid prefix rules such as /search that also block /search-for-... articles.
      disallow: ["/api/"],
    },
    sitemap: site ? new URL("/sitemap.xml", site).href : undefined,
  };
}
