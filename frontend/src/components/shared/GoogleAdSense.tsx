"use client";

import { usePathname } from "next/navigation";
import { isPrivateRoute } from "@/lib/private-route";

// A plain async script, because React places it in the server-rendered <head>, where
// AdSense looks for it. next/script would add it only after the page loads.
export function GoogleAdSense({ publisherId }: { publisherId: string }) {
  if (isPrivateRoute(usePathname())) return null;
  return (
    <script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-${publisherId}`}
      crossOrigin="anonymous"
    />
  );
}
