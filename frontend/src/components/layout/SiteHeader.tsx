"use client";

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bookmark,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  User,
  X,
} from "lucide-react";
import type { NavigationArticle, Category } from "@/types/news";
import { useAuth } from "@/components/providers/AuthProvider";
import { useBookmarks } from "@/components/providers/BookmarkProvider";
import { NewsletterForm } from "@/components/shared/NewsletterForm";
import { formatPublishDate } from "@/lib/api";
import { clientApiFetch } from "@/lib/http";
import { ArticleImage } from "@/components/shared/ArticleImage";
import { useModalFocus } from "@/hooks/useModalFocus";
import { BrandLogo } from "@/components/shared/BrandLogo";

interface SiteHeaderProps {
  categories: Category[];
  allArticles: NavigationArticle[];
  showSubscribe?: boolean;
}

const DEFAULT_TODAY_LABEL = "Wednesday, November 25, 2026";
const emptySubscribe = () => () => {};
function getTodayLabel() {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());
}

export function SiteHeader({ categories, allArticles, showSubscribe = true }: SiteHeaderProps) {
  const router = useRouter();
  const { user, isStaff, logout } = useAuth();
  const { bookmarkedIds, hydrated } = useBookmarks();

  const todayLabel = useSyncExternalStore(
    emptySubscribe,
    getTodayLabel,
    () => DEFAULT_TODAY_LABEL
  );
  const [scrolled, setScrolled] = useState(false);
  const [hoveredCat, setHoveredCat] = useState<string | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  useModalFocus(modalRef, searchOpen || drawerOpen || subscribeOpen);
  const navCategories = categories.filter((category) => category.show_in_nav);
  const [searchQuery, setSearchQuery] = useState("");
  const [remoteSearchState, setRemoteSearchState] = useState<{
    query: string;
    results: NavigationArticle[];
  } | null>(null);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!searchOpen || !q) {
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await clientApiFetch<NavigationArticle[]>(
          `/api/v1/search?q=${encodeURIComponent(q)}&limit=6`
        );
        if (!cancelled && Array.isArray(res.data)) {
          setRemoteSearchState({ query: q.toLowerCase(), results: res.data });
        }
      } catch {
        if (!cancelled) setRemoteSearchState(null);
      }
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchOpen, searchQuery]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 44);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Keyboard shortcuts: Cmd/Ctrl+K for search, Escape to close modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setDrawerOpen(false);
        setSubscribeOpen(false);
        setAccountOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const megaMenuArticles = useMemo(() => {
    if (!hoveredCat) return [];
    return allArticles.filter((a) => a.category.slug === hoveredCat).slice(0, 4);
  }, [hoveredCat, allArticles]);

  const liveSearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (searchOpen && q && remoteSearchState?.query === q) {
      return remoteSearchState.results;
    }
    if (!q) return allArticles.slice(0, 4);
    return allArticles
      .filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.excerpt.toLowerCase().includes(q) ||
          a.category.name.toLowerCase().includes(q) ||
          a.author.name.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [searchOpen, searchQuery, allArticles, remoteSearchState]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setDrawerOpen(false);
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  };

  const bookmarkCount = hydrated ? bookmarkedIds.length : 0;

  return (
    <>
      {/* TIER 1: DESKTOP BLACK TOP UTILITY BAR (Matches buzzpress365.com tdi_49 #000000) */}
      <div className="hidden bg-black text-white lg:block">
        <div className="container-editorial flex h-11 items-center justify-between text-xs">
          <div className="flex items-center gap-4 font-ui text-white/85">
            <span>{todayLabel}</span>
          </div>

          <div className="flex items-center gap-5">
            {/* Bookmark Counter with Signature Amber Badge */}
            <Link
              href="/bookmarks"
              className="group flex items-center gap-1.5 font-ui text-white/90 transition-colors hover:text-[#e4a41e]"
              title="Favorite Articles"
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>Saved</span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#e4a41e] px-1.5 font-ui text-[11px] font-bold text-black">
                {bookmarkCount}
              </span>
            </Link>

            {/* Account Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((o) => !o)}
                className="flex cursor-pointer items-center gap-1.5 font-ui text-white/90 transition-colors hover:text-[#e4a41e]"
              >
                <User className="h-3.5 w-3.5" />
                <span>{user ? user.name : "My account"}</span>
                <ChevronDown className="h-3 w-3" />
              </button>

              {accountOpen && (
                <div
                  onMouseLeave={() => setAccountOpen(false)}
                  className="absolute right-0 top-full z-50 mt-2.5 w-60 border border-[#eaeaea] bg-white p-4 text-black shadow-xl"
                >
                  {user ? (
                    <>
                      <p className="font-display text-sm font-bold">{user.name}</p>
                      <p className="mt-0.5 font-ui text-[11px] text-[#777777]">{user.email}</p>
                      <div className="mt-3.5 flex flex-col gap-2">
                        {isStaff && (
                          <Link
                            href="/admin"
                            onClick={() => setAccountOpen(false)}
                            className="block bg-[#504bdc] py-2 text-center font-ui text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-black"
                          >
                            Admin Dashboard →
                          </Link>
                        )}
                        <Link
                          href="/bookmarks"
                          onClick={() => setAccountOpen(false)}
                          className="block border border-[#eaeaea] py-2 text-center font-ui text-xs font-bold uppercase tracking-wider text-black hover:border-black"
                        >
                          Favorite Articles ({bookmarkCount})
                        </Link>
                        <Link
                          href="/account/password"
                          onClick={() => setAccountOpen(false)}
                          className="block border border-[#eaeaea] py-2 text-center font-ui text-xs font-bold uppercase tracking-wider text-black hover:border-black"
                        >
                          Change Password
                        </Link>
                        <button
                          type="button"
                          onClick={async () => {
                            setAccountOpen(false);
                            await logout();
                            router.refresh();
                          }}
                          className="mt-1 inline-flex cursor-pointer items-center justify-center gap-1.5 border-t border-[#eaeaea] pt-2.5 font-ui text-xs font-bold uppercase tracking-wider text-red-600 hover:text-black"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="font-display text-sm font-bold">Get into your account</p>
                      <p className="mt-1 font-ui text-xs text-[#777777]">
                        Save and sync your favorite articles across devices.
                      </p>
                      <div className="mt-3.5 flex flex-col gap-2">
                        <Link
                          href="/login"
                          onClick={() => setAccountOpen(false)}
                          className="block bg-black py-2 text-center font-ui text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#504bdc]"
                        >
                          Sign In
                        </Link>
                        <Link
                          href="/register"
                          onClick={() => setAccountOpen(false)}
                          className="block border border-[#eaeaea] py-2 text-center font-ui text-xs font-bold uppercase tracking-wider text-black transition-colors hover:border-black"
                        >
                          Create Account
                        </Link>
                        <Link
                          href="/admin"
                          onClick={() => setAccountOpen(false)}
                          className="mt-1 block border-t border-[#eaeaea] pt-2.5 text-center font-ui text-xs font-bold uppercase tracking-wider text-[#504bdc] transition-colors hover:text-black"
                        >
                          Admin Dashboard →
                        </Link>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {showSubscribe && (
              <button
                type="button"
                onClick={() => setSubscribeOpen(true)}
                className="cursor-pointer bg-[#504bdc] px-4 py-1.5 font-ui text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#e4a41e] hover:text-black"
              >
                Subscribe
              </button>
            )}
          </div>
        </div>
      </div>

      {/* TIER 2: STICKY MAIN NAVIGATION BAR (#F4F4F4 surface matching buzzpress365.com tdi_77) */}
      <header
        onMouseLeave={() => setHoveredCat(null)}
        className={`sticky top-0 z-40 border-b border-[#eaeaea] transition-shadow duration-200 ${
          scrolled ? "bg-white/95 shadow-md backdrop-blur-md" : "bg-[#f4f4f4]"
        }`}
      >
        <div className="container-editorial flex h-16 items-center justify-between lg:h-[74px]">
          {/* Left: Hamburger + Brand Masthead */}
          <div className="flex items-center gap-3 lg:gap-4">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="flex h-10 w-10 cursor-pointer items-center justify-center border border-transparent text-black transition-colors hover:border-[#dddddd] hover:bg-white hover:text-[#504bdc]"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link href="/" className="block min-w-0 shrink-0">
              <BrandLogo className="w-[145px] min-[375px]:w-[185px] sm:w-[240px] lg:w-[240px] min-[1440px]:w-[280px]" />
            </Link>
          </div>

          {/* Center: Desktop Category Navigation with Hover Mega Menu */}
          <nav aria-label="Main navigation" className="hidden min-w-0 items-center gap-1 min-[1440px]:flex">
            {navCategories.map((c) => {
              const active = hoveredCat === c.slug;
              return (
                <Link
                  key={c.slug}
                  href={`/category/${c.slug}`}
                  onMouseEnter={() => setHoveredCat(c.slug)}
                  className={`relative px-3.5 py-2 font-ui text-[13.5px] font-bold uppercase tracking-wider transition-colors ${
                    active ? "text-[#504bdc]" : "text-black hover:text-[#504bdc]"
                  }`}
                >
                  {c.name}
                  <span
                    className={`absolute bottom-0 left-3.5 right-3.5 h-[2px] bg-[#504bdc] transition-transform duration-200 ${
                      active ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </Link>
              );
            })}
            <Link
              href="/authors"
              onMouseEnter={() => setHoveredCat(null)}
              className="px-3.5 py-2 font-ui text-[13.5px] font-bold uppercase tracking-wider text-black transition-colors hover:text-[#504bdc]"
            >
              Top Authors
            </Link>
          </nav>

          {/* Right: Live Search Trigger + Mobile Bookmark */}
          <div className="flex items-center gap-2">
            <Link
              href="/bookmarks"
              aria-label="Favorite Articles"
              className="relative flex h-10 w-10 items-center justify-center text-black hover:text-[#504bdc] lg:hidden"
            >
              <Bookmark className="h-5 w-5" />
              <span className="absolute right-0.5 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#e4a41e] px-1 text-[10px] font-bold text-black">
                {bookmarkCount}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search articles"
              className="flex h-10 cursor-pointer items-center gap-2 border border-[#dddddd] bg-white px-3 text-xs text-[#666666] transition-colors hover:border-[#504bdc] hover:text-black"
            >
              <Search className="h-4 w-4 text-black" />
              <span className="hidden font-ui sm:inline">Search stories...</span>
              <kbd className="hidden border border-[#eaeaea] bg-[#f4f4f4] px-1.5 py-0.5 font-mono text-[10px] text-[#777777] md:inline">
                ⌘K
              </kbd>
            </button>
          </div>
        </div>

        {/* HOVER MEGA MENU PANEL (Desktop) */}
        {hoveredCat && megaMenuArticles.length > 0 && (
          <div className="hidden border-t border-[#eaeaea] bg-white shadow-xl min-[1440px]:block">
            <div className="container-editorial py-7">
              <div className="mb-4 flex items-center justify-between">
                <span className="font-ui text-xs font-bold uppercase tracking-widest text-[#777777]">
                  Latest in{" "}
                  <strong className="text-[#504bdc]">
                    {categories.find((c) => c.slug === hoveredCat)?.name}
                  </strong>
                </span>
                <Link
                  href={`/category/${hoveredCat}`}
                  onClick={() => setHoveredCat(null)}
                  className="inline-flex items-center gap-1.5 font-ui text-xs font-bold uppercase tracking-wider text-black hover:text-[#504bdc]"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-4 gap-6">
                {megaMenuArticles.map((art) => (
                  <Link
                    key={art.id}
                    href={`/${art.slug}`}
                    onClick={() => setHoveredCat(null)}
                    className="group flex flex-col"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#f4f4f4]">
                      <ArticleImage
                        src={art.featured_image}
                        sizes="(max-width: 767px) 80px, 280px"
                        alt={art.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <h4 className="mt-2.5 font-display text-sm font-bold leading-[1.3] text-black transition-colors group-hover:text-[#504bdc] line-clamp-2">
                      {art.title}
                    </h4>
                    <span className="mt-1 font-ui text-[11px] text-[#777777]">
                      {formatPublishDate(art.published_at)}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* LIVE AJAX SEARCH MODAL */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 px-4 pt-16 backdrop-blur-xs sm:pt-24"
          onClick={() => setSearchOpen(false)}
        >
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-label="Search articles"
            tabIndex={-1}
            className="w-full max-w-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center border-b border-[#eaeaea] px-5 py-4"
            >
              <Search className="mr-3 h-5 w-5 text-[#504bdc]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search headlines, topics, authors..."
                aria-label="Search articles"
                className="min-w-0 flex-1 bg-transparent font-display text-base font-medium text-black outline-none placeholder:text-[#999999]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="mr-2 cursor-pointer text-xs font-semibold text-[#777777] hover:text-black"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="cursor-pointer p-1 text-[#777777] hover:text-black"
              >
                <X className="h-5 w-5" />
              </button>
            </form>

            <div className="max-h-[60vh] overflow-y-auto p-5">
              <p className="mb-3 font-ui text-[11px] font-bold uppercase tracking-widest text-[#777777]">
                {searchQuery.trim()
                  ? `Instant Matches (${liveSearchResults.length})`
                  : "Trending & Recent Stories"}
              </p>

              {liveSearchResults.length === 0 ? (
                <p className="py-8 text-center font-ui text-sm text-[#777777]">
                  No stories matched &ldquo;{searchQuery}&rdquo;. Try another keyword.
                </p>
              ) : (
                <div className="divide-y divide-[#eaeaea]">
                  {liveSearchResults.map((art) => (
                    <Link
                      key={art.id}
                      href={`/${art.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="group flex items-center gap-4 py-3"
                    >
                      <ArticleImage
                        src={art.featured_image}
                        sizes="(max-width: 767px) 80px, 280px"
                        alt={art.title}
                        className="h-14 w-20 shrink-0 object-cover bg-[#f4f4f4]"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="font-ui text-[11px] font-bold uppercase tracking-wider text-[#504bdc]">
                          {art.category.name}
                        </span>
                        <h4 className="font-display text-sm font-bold leading-snug text-black group-hover:text-[#504bdc] line-clamp-2">
                          {art.title}
                        </h4>
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              <div className="mt-4 border-t border-[#eaeaea] pt-3 text-right">
                <button
                  type="button"
                  onClick={handleSearchSubmit}
                  className="inline-flex cursor-pointer items-center gap-1.5 font-ui text-xs font-bold uppercase tracking-wider text-[#504bdc] hover:text-black"
                >
                  View all search results <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FULL-SCREEN MEGAMENU / MOBILE DRAWER (Matches buzzpress365.com Megamenu Modal) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/80 backdrop-blur-xs"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            tabIndex={-1}
            className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-white p-6 shadow-2xl sm:max-w-lg sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#eaeaea] pb-4">
              <Link
                href="/"
                onClick={() => setDrawerOpen(false)}
                className="block min-w-0"
              >
                <BrandLogo className="w-[220px] sm:w-[264px]" />
              </Link>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation drawer"
                className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[#eaeaea] text-black hover:bg-black hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Search bar inside Drawer */}
            <form onSubmit={handleSearchSubmit} className="mt-5 flex border border-[#dddddd]">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search WonderBuzz365..."
                aria-label="Search articles"
                className="h-11 min-w-0 flex-1 px-3.5 font-ui text-sm outline-none"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="flex w-11 cursor-pointer items-center justify-center bg-black text-white hover:bg-[#504bdc]"
              >
                <Search className="h-4 w-4" />
              </button>
            </form>

            {/* Sections Grid */}
            <div className="mt-7 grid grid-cols-1 gap-7 sm:grid-cols-2">
              <div>
                <h3 className="mb-3 font-ui text-xs font-bold uppercase tracking-widest text-[#504bdc]">
                  News Sections
                </h3>
                <ul className="space-y-2.5">
                  {navCategories.map((c) => (
                    <li key={c.slug}>
                      <Link
                        href={`/category/${c.slug}`}
                        onClick={() => setDrawerOpen(false)}
                        className="flex items-center justify-between font-display text-base font-bold text-black hover:text-[#504bdc]"
                      >
                        <span>{c.name}</span>
                        <span className="font-ui text-xs font-normal text-[#777777]">
                          {c.post_count}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="mb-3 font-ui text-xs font-bold uppercase tracking-widest text-[#504bdc]">
                  Company & Reader
                </h3>
                <ul className="space-y-2.5 font-ui text-sm font-semibold text-[#333333]">
                  <li>
                    <Link
                      href="/authors"
                      onClick={() => setDrawerOpen(false)}
                      className="hover:text-[#504bdc]"
                    >
                      Top Authors
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/bookmarks"
                      onClick={() => setDrawerOpen(false)}
                      className="hover:text-[#504bdc]"
                    >
                      Favorite Articles ({bookmarkCount})
                    </Link>
                  </li>
                  {showSubscribe && (
                    <li>
                      <Link
                        href="/newsletter"
                        onClick={() => setDrawerOpen(false)}
                        className="hover:text-[#504bdc]"
                      >
                        Daily Newsletter
                      </Link>
                    </li>
                  )}
                  <li>
                    <Link
                      href="/p/about-us"
                      onClick={() => setDrawerOpen(false)}
                      className="hover:text-[#504bdc]"
                    >
                      About Us
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/p/contact-us"
                      onClick={() => setDrawerOpen(false)}
                      className="hover:text-[#504bdc]"
                    >
                      Contact Us
                    </Link>
                  </li>
                  <li>
                    <Link
                      href={user ? "/account/password" : "/login"}
                      onClick={() => setDrawerOpen(false)}
                      className="hover:text-[#504bdc]"
                    >
                      {user ? "Change Password" : "Sign In / Register"}
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/admin"
                      onClick={() => setDrawerOpen(false)}
                      className="text-[#504bdc] hover:text-black"
                    >
                      Admin CMS
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-auto pt-8 text-xs text-[#777777]">
              © {new Date().getFullYear()} WonderBuzz365. All rights reserved.
            </div>
          </div>
        </div>
      )}

      {/* SUBSCRIBE POPUP MODAL (Matches buzzpress365.com Top Bar Subscribe Popup) */}
      {showSubscribe && subscribeOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-xs"
          onClick={() => setSubscribeOpen(false)}
        >
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-label="Subscribe"
            tabIndex={-1}
            className="relative w-full max-w-xl bg-[#fdf2f1] p-7 shadow-2xl sm:p-10"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSubscribeOpen(false)}
              aria-label="Close subscribe modal"
              className="absolute right-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center bg-white text-black hover:bg-black hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="font-ui text-xs font-bold uppercase tracking-widest text-[#504bdc]">
              Newsletter
            </span>
            <h3 className="mt-2 font-display text-2xl font-black leading-tight text-black sm:text-3xl">
              Join our community of <span className="text-[#504bdc]">SUBSCRIBERS</span> and be part
              of the conversation.
            </h3>
            <p className="mt-3 font-serif text-sm leading-relaxed text-[#555555]">
              Get the day&apos;s essential local reporting, innovation dispatches, and weekend reads
              straight to your inbox. We respect your privacy and never spam.
            </p>

            <div className="mt-6">
              <NewsletterForm />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
