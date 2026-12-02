"use client";

import React from "react";
import Link from "next/link";
import { ArrowUp } from "lucide-react";
import type { Article, Category } from "@/types/news";

interface SiteFooterProps {
  categories: Category[];
  trending: Article[];
}

export function SiteFooter({ categories, trending }: SiteFooterProps) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="bg-black text-white">
      {/* TIER 1: 4-COLUMN EDITORIAL FOOTER (Matches buzzpress365.com tdi_263) */}
      <div className="container-editorial py-14 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Col 1: Brand & Mission */}
          <div className="lg:col-span-3">
            <Link href="/" className="inline-flex items-baseline gap-1.5">
              <span className="font-display text-2xl font-black tracking-tight text-white">
                SUNFLOWER
              </span>
              <span className="font-display text-2xl font-black tracking-tight text-[#e4a41e]">
                NEWS
              </span>
            </Link>
            <p className="mt-4 font-serif text-sm leading-[1.8] text-white/70">
              Sunflower News — Where voices unite, stories flourish, and community thrives through
              open dialogue, rigorous reporting, and meaningful connections.
            </p>
          </div>

          {/* Col 2: About Us & Policies */}
          <div className="lg:col-span-2">
            <h3 className="font-ui text-xs font-bold uppercase tracking-widest text-[#e4a41e]">
              About Us
            </h3>
            <ul className="mt-4 space-y-2.5 font-ui text-sm text-white/75">
              <li>
                <Link href="/authors" className="transition-colors hover:text-white">
                  Top Authors
                </Link>
              </li>
              <li>
                <Link href="/p/about-us" className="transition-colors hover:text-white">
                  Our Newsroom
                </Link>
              </li>
              <li>
                <Link href="/p/contact-us" className="transition-colors hover:text-white">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/p/cookie-policy" className="transition-colors hover:text-white">
                  Cookie Policy
                </Link>
              </li>
              <li>
                <Link href="/p/terms-of-service" className="transition-colors hover:text-white">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/p/privacy-policy" className="transition-colors hover:text-white">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Trending Stories */}
          <div className="lg:col-span-4">
            <h3 className="font-ui text-xs font-bold uppercase tracking-widest text-[#e4a41e]">
              Trending
            </h3>
            <div className="mt-4 space-y-4">
              {trending.slice(0, 3).map((art) => (
                <div key={art.id} className="group border-b border-white/10 pb-3.5 last:border-b-0 last:pb-0">
                  <Link
                    href={`/category/${art.category.slug}`}
                    className="font-ui text-[11px] font-bold uppercase tracking-wider text-[#9c99ff] hover:text-[#e4a41e]"
                  >
                    {art.category.name}
                  </Link>
                  <h4 className="mt-1 font-display text-sm font-bold leading-snug text-white transition-colors group-hover:text-[#e4a41e] line-clamp-2">
                    <Link href={`/${art.slug}`}>{art.title}</Link>
                  </h4>
                </div>
              ))}
            </div>
          </div>

          {/* Col 4: Categories with Counts */}
          <div className="lg:col-span-3">
            <h3 className="font-ui text-xs font-bold uppercase tracking-widest text-[#e4a41e]">
              Categories
            </h3>
            <ul className="mt-4 divide-y divide-white/10">
              {categories.map((cat) => (
                <li key={cat.slug}>
                  <Link
                    href={`/category/${cat.slug}`}
                    className="group flex items-center justify-between py-2.5 font-ui text-sm text-white/80 transition-colors hover:text-white"
                  >
                    <span className="font-medium group-hover:text-[#e4a41e]">{cat.name}</span>
                    <span className="bg-white/10 px-2 py-0.5 text-xs font-semibold text-white/75 group-hover:bg-[#504bdc] group-hover:text-white">
                      {cat.post_count}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* TIER 2: BOTTOM LEGAL BAR + SOCIALS + SCROLL TO TOP */}
      <div className="border-t border-white/15">
        <div className="container-editorial flex flex-col items-center justify-between gap-4 py-6 text-xs text-white/60 sm:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <span>© {new Date().getFullYear()} Sunflower News. All rights reserved.</span>
            <Link href="/p/privacy-policy" className="hover:text-white">
              Privacy
            </Link>
            <Link href="/p/terms-of-service" className="hover:text-white">
              Terms
            </Link>
            <Link href="/p/contact-us" className="hover:text-white">
              Contact
            </Link>
          </div>

          <div className="flex items-center gap-4">
            {["Facebook", "Instagram", "X", "TikTok", "YouTube"].map((social) => (
              <a
                key={social}
                href={`https://${social.toLowerCase()}.com`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-ui text-xs font-semibold text-white/70 transition-colors hover:text-[#e4a41e]"
              >
                {social}
              </a>
            ))}
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Scroll to top"
              className="ml-2 flex h-9 w-9 cursor-pointer items-center justify-center bg-[#504bdc] text-white transition-colors hover:bg-[#e4a41e] hover:text-black"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
