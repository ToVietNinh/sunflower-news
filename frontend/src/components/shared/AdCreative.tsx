import type { AdPlacement } from "@/types/news";
import { hasAdCreative } from "@/lib/ads";

const FRAME_SIZES = {
  leaderboard: "h-[100px] max-w-[970px] md:h-[90px]",
  billboard: "h-[250px] max-w-[970px]",
  halfpage: "h-[250px] max-w-[300px] lg:h-[600px]",
  rectangle: "h-[250px] max-w-[336px]",
  "in-article": "h-[250px] max-w-[728px]",
  anchor: "h-[50px] max-w-[320px] md:h-[90px] md:max-w-[728px]",
};

export function AdCreative({
  ad,
  variant,
}: {
  ad: AdPlacement;
  variant: keyof typeof FRAME_SIZES;
}) {
  if (!hasAdCreative(ad)) return null;

  return (
    <div data-ad-slot={ad.slotId} className="flex w-full flex-col items-center gap-1.5">
      <span className="font-ui text-[10px] uppercase tracking-widest text-[#777777]">
        Advertisement
      </span>
      <iframe
        title="Advertisement"
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="strict-origin-when-cross-origin"
        className={`block w-full border-0 ${FRAME_SIZES[variant]}`}
        srcDoc={`<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><base target="_blank"><style>html,body{margin:0;width:100%;min-height:100%;}body{display:flex;justify-content:center;align-items:center;}img,video,iframe{max-width:100%;}img,video{height:auto;}</style></head><body>${ad.code}</body></html>`}
      />
    </div>
  );
}
