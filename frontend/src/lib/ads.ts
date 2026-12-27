import type { AdPlacement } from "@/types/news";

export function hasAdCreative(ad: AdPlacement): boolean {
  const code = ad.code.trim().replace(/<!--[\s\S]*?-->/g, "");
  return ad.enabled && /<(?:a|div|figure|iframe|img|ins|p|picture|script|span|video)\b/i.test(code);
}

/** Returns the AdSense publisher ID (pub-...) read at runtime, or null when AdSense is off. */
export function getAdSensePublisherId(): string | null {
  return /^(?:ca-)?(pub-\d{16})$/.exec(process.env.ADSENSE_PUBLISHER_ID?.trim() ?? "")?.[1] ?? null;
}
