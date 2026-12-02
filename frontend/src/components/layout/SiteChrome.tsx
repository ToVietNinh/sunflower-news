"use client";

import React from "react";
import { usePathname } from "next/navigation";
import type { Article, Category } from "@/types/news";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { StickyBottomAd } from "@/components/shared/StickyBottomAd";

interface SiteChromeProps {
  categories: Category[];
  allArticles: Article[];
  trending: Article[];
  children: React.ReactNode;
}

export function SiteChrome({
  categories,
  allArticles,
  trending,
  children,
}: SiteChromeProps) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      <SiteHeader categories={categories} allArticles={allArticles} />
      <main className="flex-1">{children}</main>
      <div className="pb-[68px] md:pb-[90px]">
        <SiteFooter categories={categories} trending={trending} />
      </div>
      <StickyBottomAd />
    </>
  );
}
