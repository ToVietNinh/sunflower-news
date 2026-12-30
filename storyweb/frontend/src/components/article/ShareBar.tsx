"use client";

import React, { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { labelsFor } from "@/lib/i18n";

const NETWORKS = [
  { name: "Facebook", link: (url: string) => `https://www.facebook.com/sharer/sharer.php?u=${url}` },
  { name: "X", link: (url: string, title: string) => `https://twitter.com/intent/tweet?url=${url}&text=${title}` },
  { name: "Pinterest", link: (url: string, title: string) => `https://pinterest.com/pin/create/button/?url=${url}&description=${title}` },
  { name: "WhatsApp", link: (url: string, title: string) => `https://api.whatsapp.com/send?text=${title}%20${url}` },
];

const buttonClass =
  "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#dddddd] bg-white px-4 font-ui text-xs font-semibold text-black transition-colors hover:border-brand hover:bg-brand hover:text-white";

export function ShareBar({ title, slug, language }: { title: string; slug: string; language: string }) {
  const [copied, setCopied] = useState(false);
  const labels = labelsFor(language);
  const pageURL = () => `${window.location.origin}/${encodeURIComponent(slug)}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(pageURL());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // The browser did not allow copying.
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 font-ui text-sm font-semibold text-[#666666]">{labels.share}</span>
      {NETWORKS.map(({ name, link }) => (
        <button
          key={name}
          type="button"
          className={buttonClass}
          onClick={() =>
            window.open(link(encodeURIComponent(pageURL()), encodeURIComponent(title)), "_blank", "noopener,noreferrer,width=640,height=520")
          }
        >
          {name}
        </button>
      ))}
      <button type="button" onClick={copyLink} className={buttonClass}>
        {copied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
        {copied ? labels.copied : labels.copyLink}
      </button>
    </div>
  );
}
