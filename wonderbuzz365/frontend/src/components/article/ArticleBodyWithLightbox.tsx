"use client";

import React, { useState } from "react";
import { X } from "lucide-react";

interface ArticleBodyWithLightboxProps {
  html: string;
}

export function ArticleBodyWithLightbox({ html }: ArticleBodyWithLightboxProps) {
  const [lightboxImg, setLightboxImg] = useState<{ src: string; alt: string } | null>(null);

  // Article body images are below the hero; emit lazy attributes during SSR too.
  const lazyHtml = html.replace(/<img\b[^>]*>/gi, (tag) => tag
    .replace(/\sloading\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s*\/?>$/, ' loading="lazy" decoding="async">'));

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.tagName === "IMG") {
      const img = target as HTMLImageElement;
      setLightboxImg({ src: img.src, alt: img.alt || "" });
    }
  };

  return (
    <>
      <div
        onClick={handleClick}
        className="article-prose"
        dangerouslySetInnerHTML={{ __html: lazyHtml }}
      />

      {lightboxImg && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-xs sm:p-8"
        >
          <button
            type="button"
            onClick={() => setLightboxImg(null)}
            aria-label="Close image preview"
            className="absolute right-5 top-5 flex h-10 w-10 cursor-pointer items-center justify-center bg-white/10 text-white hover:bg-[#e4a41e] hover:text-black"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxImg.src}
            alt={lightboxImg.alt}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[82vh] max-w-full object-contain shadow-2xl"
          />
          {lightboxImg.alt && (
            <p className="mt-4 max-w-2xl text-center font-ui text-xs text-white/80">
              {lightboxImg.alt}
            </p>
          )}
        </div>
      )}
    </>
  );
}
