"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import type { AdPlacement } from "@/types/news";
import { AdCreative } from "./AdCreative";

/**
 * Dismissible Sticky Bottom Anchor Ad Bar (728x90 Desktop / 320x50 Mobile).
 */
export function StickyBottomAd({ ad, onDismiss }: {
  ad?: AdPlacement | null;
  onDismiss?: () => void;
}) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || ad === null) return null;

  return (
    <div
      data-ad-slot="global-sticky-bottom"
      role="complementary"
      aria-label="Sticky Advertisement"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#dddddd] bg-white/95 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur-sm"
    >
      <div className="container-editorial relative flex items-center justify-center py-2">
        {ad ? (
          <AdCreative ad={ad} variant="anchor" />
        ) : (
          <div className="flex h-[50px] w-full max-w-[320px] items-center justify-center border border-dashed border-[#cccccc] bg-[#f7f7f7] px-3 text-center md:h-[72px] md:max-w-[728px]">
            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5">
              <span className="font-ui text-[10px] font-bold uppercase tracking-widest text-[#999999]">
                Advertisement
              </span>
              <span className="text-[#cccccc]">·</span>
              <span className="font-display text-xs font-bold text-[#666666]">
                <span className="hidden md:inline">728 × 90 Sticky Anchor Ad</span>
                <span className="md:hidden">320 × 50 Mobile Anchor Ad</span>
              </span>
              <span className="hidden font-mono text-[10px] text-[#999999] sm:inline">
                (slot: global-sticky-bottom)
              </span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setDismissed(true);
            onDismiss?.();
          }}
          aria-label="Close advertisement"
          className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center border border-[#dddddd] bg-white text-[#666666] transition-colors hover:border-black hover:bg-black hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
