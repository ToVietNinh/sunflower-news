import "server-only";
import type { Metadata } from "next";
import { openGraphLocale } from "./i18n";
import { SITE } from "./site";

export function getSiteURL(): URL | undefined {
  const value = process.env.SITE_URL?.trim();
  if (!value) return undefined;
  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("SITE_URL must be the public website origin");
  }
  return url;
}

export function absoluteURL(path: string): string {
  return new URL(path, getSiteURL() ?? "http://localhost:3001").href;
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

/** Chinese and Japanese characters take about twice the space of Latin letters. */
function textWidth(letter: string): number {
  return /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/u.test(letter) ? 2 : 1;
}

function widthOf(text: string): number {
  return Array.from(text).reduce((width, letter) => width + textWidth(letter), 0);
}

export function truncateText(value: string, limit: number): string {
  const text = plainText(value);
  if (widthOf(text) <= limit) return text;
  let prefix = "";
  let width = 0;
  for (const letter of Array.from(text)) {
    width += textWidth(letter);
    if (width > limit - 1) break;
    prefix += letter;
  }
  const boundary = prefix.lastIndexOf(" ");
  return (boundary >= 0 && widthOf(prefix.slice(boundary)) < 20 ? prefix.slice(0, boundary) : prefix).trimEnd() + "…";
}

export function metaDescription(value: string, fallback: string = SITE.description): string {
  const text = plainText(value);
  return truncateText(widthOf(text) < 140 ? `${text} ${plainText(fallback)}` : text, 160);
}

export function pageMetadata({ title, description, path, image, language, article = false, noindex = false }: {
  title: string; description: string; path: string; image?: string; language?: string; article?: boolean; noindex?: boolean;
}): Metadata {
  const cleanTitle = plainText(title);
  // The site description is in English, so it does not complete a text in another language.
  const summary = metaDescription(description, language && language !== "en" ? "" : SITE.description);
  const url = absoluteURL(path);
  const images = [absoluteURL(image || "/social-image")];
  return {
    title: { absolute: cleanTitle }, description: summary,
    alternates: { canonical: url },
    robots: { "max-image-preview": "large", ...(noindex ? { index: false, follow: false } : {}) },
    openGraph: { title: cleanTitle, description: summary, url, type: article ? "article" : "website", siteName: SITE.name, locale: openGraphLocale(language), images },
    twitter: { card: "summary_large_image", title: cleanTitle, description: summary, images },
  };
}

export function articleModifiedDate(publishedAt: string, modifiedAt?: string): string {
  return modifiedAt && Date.parse(modifiedAt) > Date.parse(publishedAt) ? modifiedAt : publishedAt;
}
