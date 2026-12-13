import type { MetadataRoute } from "next";
import { getSiteURL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const site = getSiteURL();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/admin", "/account/", "/bookmarks", "/login", "/register", "/forgot-password", "/reset-password", "/search"],
    },
    sitemap: site ? new URL("/sitemap.xml", site).href : undefined,
  };
}
