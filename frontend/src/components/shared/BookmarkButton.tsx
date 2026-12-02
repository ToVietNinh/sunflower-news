"use client";

import React from "react";
import { Bookmark } from "lucide-react";
import { useBookmarks } from "@/components/providers/BookmarkProvider";

interface BookmarkButtonProps {
  articleId: number;
  articleTitle?: string;
  variant?: "light" | "dark" | "overlay";
  showLabel?: boolean;
  className?: string;
}

export function BookmarkButton({
  articleId,
  articleTitle,
  variant = "light",
  showLabel = false,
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
      ? "bg-white/95 text-black hover:bg-[#504bdc] hover:text-white shadow-sm"
      : variant === "dark"
        ? "bg-white/10 text-white hover:bg-[#e4a41e] hover:text-black"
        : "border border-[#eaeaea] bg-white text-[#444444] hover:border-[#504bdc] hover:text-[#504bdc]";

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
          saved ? "scale-110 fill-[#e4a41e] text-[#e4a41e]" : ""
        }`}
      />
      {showLabel && <span>{saved ? "Saved" : "Save"}</span>}
    </button>
  );
}
