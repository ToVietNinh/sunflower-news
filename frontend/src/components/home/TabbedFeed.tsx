"use client";

import React, { useState } from "react";
import type { Article } from "@/types/news";
import { ArticleCard } from "@/components/shared/ArticleCard";

interface TabbedFeedProps {
  latest: Article[];
  recommended: Article[];
}

export function TabbedFeed({ latest, recommended }: TabbedFeedProps) {
  const [activeTab, setActiveTab] = useState<"latest" | "recommended">("latest");
  const items = activeTab === "latest" ? latest : recommended;

  return (
    <div className="flex h-full flex-col">
      {/* Tab Bar matching BuzzPress365 Tabbed Content (Latest / Recommended) */}
      <div className="mb-5 flex items-center border-b-2 border-[#eaeaea]">
        <button
          type="button"
          onClick={() => setActiveTab("latest")}
          className={`relative -mb-[2px] flex-1 cursor-pointer pb-3 text-left font-display text-sm font-extrabold uppercase tracking-wider transition-colors sm:text-base ${
            activeTab === "latest"
              ? "border-b-2 border-[#504bdc] text-black"
              : "text-[#888888] hover:text-black"
          }`}
        >
          Latest
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("recommended")}
          className={`relative -mb-[2px] flex-1 cursor-pointer pb-3 text-left font-display text-sm font-extrabold uppercase tracking-wider transition-colors sm:text-base ${
            activeTab === "recommended"
              ? "border-b-2 border-[#504bdc] text-black"
              : "text-[#888888] hover:text-black"
          }`}
        >
          Recommended
        </button>
      </div>

      {/* Article List */}
      <div className="flex flex-1 flex-col">
        {items.slice(0, 5).map((article) => (
          <ArticleCard key={article.id} article={article} variant="compact" />
        ))}
      </div>
    </div>
  );
}
