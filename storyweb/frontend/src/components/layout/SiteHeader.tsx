"use client";

import { SITE } from "@/lib/site";
import React, { useEffect, useMemo, useRef, useState } from "react";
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
}

export function SiteHeader({ categories, allArticles }: SiteHeaderProps) {
  const router = useRouter();
  const { user, isStaff, logout } = useAuth();
  const { bookmarkedIds, hydrated } = useBookmarks();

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
      <header onMouseLeave={() => setHoveredCat(null)} className="sticky top-0 z-40 shadow-md">
        <div className="bg-night text-white">
          <div className="container-editorial flex h-16 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open menu"
                className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center transition-colors hover:text-gold"
              >
                <Menu className="h-5 w-5" />
              </button>
              <Link href="/" className="min-w-0">
                <BrandLogo onDark className="text-2xl sm:text-[28px]" />
              </Link>
            </div>

            <div className="flex items-center gap-1 font-ui text-sm sm:gap-4">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search stories"
                className="flex h-10 min-w-10 cursor-pointer items-center justify-center gap-1.5 transition-colors hover:text-gold"
              >
                <Search className="h-[18px] w-[18px]" />
                <span className="hidden sm:inline">Search</span>
              </button>
              <Link
                href="/bookmarks"
                aria-label={`Saved stories (${bookmarkCount})`}
                className="flex h-10 min-w-10 items-center justify-center gap-1.5 transition-colors hover:text-gold"
              >
                <Bookmark className="h-[18px] w-[18px]" />
                <span className="hidden sm:inline">Saved</span>
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1.5 text-[11px] font-bold text-black">
                  {bookmarkCount}
                </span>
              </Link>
              <div className="hidden items-center gap-4 lg:flex">
            {/* Account Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((o) => !o)}
                className="flex h-10 cursor-pointer items-center gap-1.5 transition-colors hover:text-gold"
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
                            className="block bg-brand py-2 text-center font-ui text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-night"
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
                          className="block bg-night py-2 text-center font-ui text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-brand"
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
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
                <button
                  type="button"
                  onClick={() => setSubscribeOpen(true)}
                  className="cursor-pointer rounded-full bg-brand px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-gold hover:text-black"
                >
                  Subscribe
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* One section per language. On a phone the row scrolls sideways. */}
        {navCategories.length > 0 && (
          <nav aria-label="Stories by language" className="bg-brand">
            <ul className="container-editorial flex gap-1 overflow-x-auto [scrollbar-width:none]">
              {navCategories.map((c) => (
                <li key={c.slug} className="shrink-0">
                  <Link
                    href={`/category/${c.slug}`}
                    lang={c.language}
                    onMouseEnter={() => setHoveredCat(c.slug)}
                    className={`block border-b-[3px] px-3.5 py-2.5 font-ui text-sm font-semibold text-white transition-colors first:pl-0 hover:border-gold ${
                      hoveredCat === c.slug ? "border-gold" : "border-transparent"
                    }`}
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {/* Newest stories of the section under the pointer */}
        {hoveredCat && megaMenuArticles.length > 0 && (
          <div className="absolute inset-x-0 top-full hidden border-t border-[#eaeaea] bg-white shadow-xl lg:block">
            <div className="container-editorial py-7">
              <div className="mb-4 flex items-center justify-between">
                <span className="font-ui text-xs font-bold uppercase tracking-widest text-[#777777]">
                  Latest in{" "}
                  <strong className="text-brand">
                    {categories.find((c) => c.slug === hoveredCat)?.name}
                  </strong>
                </span>
                <Link
                  href={`/category/${hoveredCat}`}
                  onClick={() => setHoveredCat(null)}
                  className="inline-flex items-center gap-1.5 font-ui text-xs font-bold uppercase tracking-wider text-black hover:text-brand"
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
                    lang={art.category.language}
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#f4f4f4]">
                      <ArticleImage
                        src={art.featured_image}
                        sizes="(max-width: 767px) 80px, 280px"
                        alt={art.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <h4 className="mt-2.5 font-display text-sm font-bold leading-[1.3] text-black transition-colors group-hover:text-brand line-clamp-2">
                      {art.title}
                    </h4>
                    <span className="mt-1 font-ui text-[11px] text-[#777777]">
                      {formatPublishDate(art.published_at, art.category.language)}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Search */}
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
              <Search className="mr-3 h-5 w-5 text-brand" />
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
                      lang={art.category.language}
                      className="group flex items-center gap-4 py-3"
                    >
                      <ArticleImage
                        src={art.featured_image}
                        sizes="(max-width: 767px) 80px, 280px"
                        alt={art.title}
                        className="h-14 w-20 shrink-0 object-cover bg-[#f4f4f4]"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="font-ui text-[11px] font-bold uppercase tracking-wider text-brand">
                          {art.category.name}
                        </span>
                        <h4 className="font-display text-sm font-bold leading-snug text-black group-hover:text-brand line-clamp-2">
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
                  className="inline-flex cursor-pointer items-center gap-1.5 font-ui text-xs font-bold uppercase tracking-wider text-brand hover:text-black"
                >
                  View all search results <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Menu */}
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
                <BrandLogo className="text-3xl" />
              </Link>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation drawer"
                className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[#eaeaea] text-black hover:bg-night hover:text-white"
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
                placeholder={`Search ${SITE.name}...`}
                aria-label="Search articles"
                className="h-11 min-w-0 flex-1 px-3.5 font-ui text-sm outline-none"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="flex w-11 cursor-pointer items-center justify-center bg-night text-white hover:bg-brand"
              >
                <Search className="h-4 w-4" />
              </button>
            </form>

            {/* Sections Grid */}
            <div className="mt-7 grid grid-cols-1 gap-7 sm:grid-cols-2">
              <div>
                <h3 className="mb-3 font-ui text-xs font-bold uppercase tracking-widest text-brand">
                  Languages
                </h3>
                <ul className="space-y-2.5">
                  {navCategories.map((c) => (
                    <li key={c.slug}>
                      <Link
                        href={`/category/${c.slug}`}
                        onClick={() => setDrawerOpen(false)}
                        lang={c.language}
                        className="flex items-center justify-between font-display text-base font-bold text-black hover:text-brand"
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
                <h3 className="mb-3 font-ui text-xs font-bold uppercase tracking-widest text-brand">
                  Reader
                </h3>
                <ul className="space-y-2.5 font-ui text-sm font-semibold text-[#333333]">
                  <li>
                    <Link
                      href="/authors"
                      onClick={() => setDrawerOpen(false)}
                      className="hover:text-brand"
                    >
                      Top Authors
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/bookmarks"
                      onClick={() => setDrawerOpen(false)}
                      className="hover:text-brand"
                    >
                      Favorite Articles ({bookmarkCount})
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/newsletter"
                      onClick={() => setDrawerOpen(false)}
                      className="hover:text-brand"
                    >
                      Daily Newsletter
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/p/about-us"
                      onClick={() => setDrawerOpen(false)}
                      className="hover:text-brand"
                    >
                      About Us
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/p/contact-us"
                      onClick={() => setDrawerOpen(false)}
                      className="hover:text-brand"
                    >
                      Contact Us
                    </Link>
                  </li>
                  <li>
                    <Link
                      href={user ? "/account/password" : "/login"}
                      onClick={() => setDrawerOpen(false)}
                      className="hover:text-brand"
                    >
                      {user ? "Change Password" : "Sign In / Register"}
                    </Link>
                  </li>
                  {isStaff && (
                    <li>
                      <Link
                        href="/admin"
                        onClick={() => setDrawerOpen(false)}
                        className="text-brand hover:text-black"
                      >
                        Admin CMS
                      </Link>
                    </li>
                  )}
                </ul>
              </div>
            </div>

            <div className="mt-auto pt-8 text-xs text-[#777777]">
              © {new Date().getFullYear()} {SITE.name}. All rights reserved.
            </div>
          </div>
        </div>
      )}

      {/* Subscribe */}
      {subscribeOpen && (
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
            className="relative w-full max-w-xl bg-blush p-7 shadow-2xl sm:p-10"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSubscribeOpen(false)}
              aria-label="Close subscribe modal"
              className="absolute right-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center bg-white text-black hover:bg-night hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="font-ui text-xs font-bold uppercase tracking-widest text-brand">
              Newsletter
            </span>
            <h3 className="mt-2 font-display text-2xl font-black leading-tight text-black sm:text-3xl">
              Hear about <span className="text-brand">new stories</span> first.
            </h3>
            <p className="mt-3 font-serif text-sm leading-relaxed text-[#555555]">
              New stories in your inbox. We respect your privacy and never spam.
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
