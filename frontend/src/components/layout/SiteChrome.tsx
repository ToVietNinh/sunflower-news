"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import type { AdPlacement, Article, Category } from "@/types/news";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { StickyBottomAd } from "@/components/shared/StickyBottomAd";

interface SiteChromeProps {
  categories: Category[];
  allArticles: Article[];
  trending: Article[];
  homeAnchorAd: AdPlacement | null;
  children: React.ReactNode;
}

export function SiteChrome({
  categories,
  allArticles,
  trending,
  homeAnchorAd,
  children,
}: SiteChromeProps) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const isHome = pathname === "/";
  const [anchorDismissed, setAnchorDismissed] = useState(false);
  const showHomeAnchor = homeAnchorAd !== null && !anchorDismissed;
  let footerSpacing = "pb-[68px] md:pb-[90px]";
  if (isHome) {
    footerSpacing = showHomeAnchor ? "pb-[94px] md:pb-[134px]" : "";
  }

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      <SiteHeader categories={categories} allArticles={allArticles} showSubscribe={!isHome} />
      <main className="flex-1">{children}</main>
      <div className={footerSpacing}>
        <SiteFooter categories={categories} trending={trending} />
      </div>
      {isHome ? (
        showHomeAnchor && (
          <StickyBottomAd key="home-anchor" ad={homeAnchorAd} onDismiss={() => setAnchorDismissed(true)} />
        )
      ) : <StickyBottomAd key="default-anchor" />}
    </>
  );
}
