"use client";

import React, { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";

interface StickyShareBarProps {
  title: string;
  slug: string;
}

export function StickyShareBar({ title, slug }: StickyShareBarProps) {
  const [copied, setCopied] = useState(false);

  const getUrl = () => {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/${slug}`;
    }
    return `https://sunflowernews.com/${slug}`;
  };

  const openShare = (network: "facebook" | "x" | "pinterest" | "whatsapp") => {
    const url = encodeURIComponent(getUrl());
    const text = encodeURIComponent(title);
    const targets: Record<typeof network, string> = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      x: `https://twitter.com/intent/tweet?url=${url}&text=${text}`,
      pinterest: `https://pinterest.com/pin/create/button/?url=${url}&description=${text}`,
      whatsapp: `https://api.whatsapp.com/send?text=${text}%20${url}`,
    };
    window.open(targets[network], "_blank", "noopener,noreferrer,width=640,height=520");
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(getUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const buttons = [
    { id: "facebook" as const, label: "Facebook", short: "FB", hover: "hover:bg-[#516eab] hover:text-white hover:border-[#516eab]" },
    { id: "x" as const, label: "X / Twitter", short: "X", hover: "hover:bg-black hover:text-white hover:border-black" },
    { id: "pinterest" as const, label: "Pinterest", short: "PIN", hover: "hover:bg-[#ca212a] hover:text-white hover:border-[#ca212a]" },
    { id: "whatsapp" as const, label: "WhatsApp", short: "WA", hover: "hover:bg-[#25d366] hover:text-white hover:border-[#25d366]" },
  ];

  return (
    <div className="flex flex-row items-center gap-2 lg:sticky lg:top-24 lg:flex-col lg:items-start">
      <div className="mr-1 flex items-center gap-1.5 font-ui text-[11px] font-bold uppercase tracking-widest text-[#777777] lg:mb-2 lg:mr-0">
        <Share2 className="h-3.5 w-3.5 text-[#504bdc]" />
        <span>Share</span>
      </div>

      {buttons.map((b) => (
        <button
          key={b.id}
          type="button"
          onClick={() => openShare(b.id)}
          aria-label={`Share on ${b.label}`}
          className={`flex h-10 w-10 cursor-pointer items-center justify-center border border-[#eaeaea] bg-white font-ui text-xs font-bold text-black transition-colors lg:w-full lg:max-w-[132px] lg:justify-start lg:gap-2.5 lg:px-3.5 ${b.hover}`}
        >
          <span className="font-display text-xs font-black">{b.short}</span>
          <span className="hidden text-xs font-semibold lg:inline">{b.label}</span>
        </button>
      ))}

      <button
        type="button"
        onClick={copyLink}
        aria-label="Copy article link"
        className="flex h-10 w-10 cursor-pointer items-center justify-center border border-[#eaeaea] bg-white font-ui text-xs font-semibold text-black transition-colors hover:border-[#504bdc] hover:bg-[#504bdc] hover:text-white lg:w-full lg:max-w-[132px] lg:justify-start lg:gap-2.5 lg:px-3.5"
      >
        {copied ? <Check className="h-4 w-4 text-[#e4a41e]" /> : <Link2 className="h-4 w-4" />}
        <span className="hidden lg:inline">{copied ? "Copied!" : "Copy Link"}</span>
      </button>
    </div>
  );
}
