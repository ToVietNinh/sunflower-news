import "server-only";
import type { Metadata } from "next";

export function getSiteURL(): URL | undefined {
  const value = process.env.SITE_URL?.trim();
  if (!value) return undefined;
  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("SITE_URL must be the public website origin");
  }
  return url;
}

export const SITE_TITLE = "WonderBuzz365 — Independent Journalism, Culture & Innovation";
export const SITE_DESCRIPTION = "Explore independent reporting on local news, education, culture, practical innovation, food and travel, with fresh stories and perspectives on WonderBuzz365.";

export function absoluteURL(path: string): string {
  return new URL(path, getSiteURL() ?? "https://wonderbuzz365.com").href;
}

export function plainText(value: string): string {
  const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '\"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”" };
  return value.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
      if (!entity.startsWith("#")) return entities[entity.toLowerCase()] ?? match;
      const code = entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : " ";
    }).replace(/\s+/g, " ").trim();
}

export function truncateText(value: string, limit: number): string {
  const text = plainText(value);
  if (Array.from(text).length <= limit) return text;
  const prefix = Array.from(text).slice(0, limit - 1).join("");
  const boundary = prefix.lastIndexOf(" ");
  return (boundary >= limit - 20 ? prefix.slice(0, boundary) : prefix).trimEnd() + "…";
}

export function metaDescription(value: string, fallback = SITE_DESCRIPTION): string {
  const text = plainText(value);
  return truncateText(text.length < 140 ? `${text} ${plainText(fallback)}` : text, 160);
}

export function pageMetadata({ title, description, path, image, article = false, noindex = false }: {
  title: string; description: string; path: string; image?: string; article?: boolean; noindex?: boolean;
}): Metadata {
  const cleanTitle = plainText(title);
  const summary = metaDescription(description);
  const url = absoluteURL(path);
  const images = [absoluteURL(image || "/social-image")];
  return {
    title: { absolute: cleanTitle }, description: summary,
    alternates: { canonical: url },
    robots: { "max-image-preview": "large", ...(noindex ? { index: false, follow: false } : {}) },
    openGraph: { title: cleanTitle, description: summary, url, type: article ? "article" : "website", siteName: "WonderBuzz365", images },
    twitter: { card: "summary_large_image", title: cleanTitle, description: summary, images },
  };
}

export function articleModifiedDate(publishedAt: string, modifiedAt?: string): string {
  return modifiedAt && Date.parse(modifiedAt) > Date.parse(publishedAt) ? modifiedAt : publishedAt;
}
