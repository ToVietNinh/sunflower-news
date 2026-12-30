"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import type { AdPlacement, NavigationArticle, Category } from "@/types/news";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { StickyBottomAd } from "@/components/shared/StickyBottomAd";
import { hasAdCreative } from "@/lib/ads";

interface SiteChromeProps {
  categories: Category[];
  allArticles: NavigationArticle[];
  trending: NavigationArticle[];
  anchorAd: AdPlacement | null;
  children: React.ReactNode;
}

export function SiteChrome({
  categories,
  allArticles,
  trending,
  anchorAd,
  children,
}: SiteChromeProps) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const isHome = pathname === "/";
  const [anchorDismissed, setAnchorDismissed] = useState(false);
  const showAnchor = anchorAd !== null && hasAdCreative(anchorAd) && !anchorDismissed;
  const footerSpacing = showAnchor ? "pb-[94px] md:pb-[134px]" : "";

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      <SiteHeader categories={categories} allArticles={allArticles} showSubscribe={!isHome} />
      <main className="page-content flex-1">{children}</main>
      <div className={footerSpacing}>
        <SiteFooter categories={categories} trending={trending} />
      </div>
      {showAnchor && (
        <StickyBottomAd ad={anchorAd} onDismiss={() => setAnchorDismissed(true)} />
      )}
    </>
  );
}
