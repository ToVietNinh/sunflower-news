"use client";

import { labelsFor } from "@/lib/i18n";
import React from "react";
import { Bookmark } from "lucide-react";
import { useBookmarks } from "@/components/providers/BookmarkProvider";

interface BookmarkButtonProps {
  articleId: number;
  articleTitle?: string;
  variant?: "light" | "dark" | "overlay";
  showLabel?: boolean;
  language?: string;
  className?: string;
}

export function BookmarkButton({
  articleId,
  articleTitle,
  variant = "light",
  showLabel = false,
  language,
  className = "",
}: BookmarkButtonProps) {
  const { isBookmarked, toggleBookmark } = useBookmarks();
  const saved = isBookmarked(articleId);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleBookmark(articleId, articleTitle);
  };

  const baseStyles =
    variant === "overlay"
      ? "bg-white/95 text-black hover:bg-brand hover:text-white shadow-sm"
      : variant === "dark"
        ? "bg-white/10 text-white hover:bg-gold hover:text-black"
        : "border border-[#eaeaea] bg-white text-[#444444] hover:border-brand hover:text-brand";

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={saved ? "Remove bookmark" : "Save article for later"}
      aria-pressed={saved}
      title={saved ? "Saved in Favorite Articles" : "Save to Favorite Articles"}
      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 transition-colors duration-200 ${
        showLabel ? "px-3 py-1.5 text-xs font-semibold uppercase tracking-wider" : "h-8 w-8"
      } ${baseStyles} ${className}`}
    >
      <Bookmark
        className={`h-3.5 w-3.5 transition-transform duration-200 ${
          saved ? "scale-110 fill-gold text-gold" : ""
        }`}
      />
      {showLabel && <span>{saved ? labelsFor(language).saved : labelsFor(language).save}</span>}
    </button>
  );
}
