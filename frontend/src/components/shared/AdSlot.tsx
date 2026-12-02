import React from "react";

export type AdSlotVariant =
  | "leaderboard"
  | "billboard"
  | "rectangle"
  | "halfpage"
  | "in-article";

interface AdSlotProps {
  slotId: string;
  variant: AdSlotVariant;
  label?: string;
  className?: string;
  dark?: boolean;
}

const SLOT_SPECS: Record<
  AdSlotVariant,
  { desktop: string; mobile: string; containerClass: string }
> = {
  leaderboard: {
    desktop: "970 × 90 Leaderboard",
    mobile: "320 × 100 Mobile Banner",
    containerClass: "w-full max-w-[970px] min-h-[100px] md:min-h-[90px]",
  },
  billboard: {
    desktop: "970 × 250 Billboard",
    mobile: "300 × 250 Medium Rectangle",
    containerClass: "w-full max-w-[970px] min-h-[250px]",
  },
  rectangle: {
    desktop: "300 × 250 Medium Rectangle",
    mobile: "300 × 250 Medium Rectangle",
    containerClass: "w-full max-w-[336px] min-h-[250px]",
  },
  halfpage: {
    desktop: "300 × 600 Half Page Sticky",
    mobile: "300 × 250 Medium Rectangle",
    containerClass: "w-full max-w-[300px] min-h-[250px] lg:min-h-[600px]",
  },
  "in-article": {
    desktop: "In-Article Fluid (728 × 90 / 336 × 280)",
    mobile: "300 × 250 In-Article",
    containerClass: "w-full min-h-[250px]",
  },
};

/**
 * Reusable Zero-CLS Advertisement Slot.
 * Replace the inner placeholder with Google AdSense (<ins className="adsbygoogle" ... />),
 * Google Publisher Tag (GPT), or custom sponsor banners using `data-ad-slot={slotId}`.
 */
export function AdSlot({
  slotId,
  variant,
  label = "Advertisement",
  className = "",
  dark = false,
}: AdSlotProps) {
  const spec = SLOT_SPECS[variant];

  return (
    <div
      data-ad-slot={slotId}
      data-ad-variant={variant}
      role="complementary"
      aria-label={label}
      className={`flex flex-col items-center justify-center ${className}`}
    >
      <span
        className={`mb-1.5 font-ui text-[10px] font-bold uppercase tracking-[0.16em] ${
          dark ? "text-white/45" : "text-[#999999]"
        }`}
      >
        {label}
      </span>

      <div
        className={`relative mx-auto flex flex-col items-center justify-center overflow-hidden border border-dashed px-4 py-4 text-center ${
          spec.containerClass
        } ${
          dark
            ? "border-white/20 bg-white/[0.04] text-white/60"
            : "border-[#d8d8d8] bg-[#f7f7f7] text-[#777777]"
        }`}
      >
        {/* Subtle editorial diagonal pattern */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(-45deg, #000 0, #000 1px, transparent 0, transparent 10px)",
          }}
        />
        <span className="relative font-display text-xs font-extrabold uppercase tracking-wider text-black/50 dark:text-white/50">
          <span className="hidden md:inline">{spec.desktop}</span>
          <span className="md:hidden">{spec.mobile}</span>
        </span>
        <span className="relative mt-1 font-mono text-[11px] text-[#888888]">
          slot: {slotId}
        </span>
      </div>
    </div>
  );
}
