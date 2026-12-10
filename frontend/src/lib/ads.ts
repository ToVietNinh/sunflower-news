import type { AdPlacement } from "@/types/news";

export function hasAdCreative(ad: AdPlacement): boolean {
  const code = ad.code.trim().replace(/<!--[\s\S]*?-->/g, "");
  return ad.enabled && /<(?:a|div|figure|iframe|img|ins|p|picture|script|span|video)\b/i.test(code);
}
