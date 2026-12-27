"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertCircle,
  BarChart3,
  ExternalLink,
  FileText,
  FolderTree,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  PenSquare,
  RefreshCw,
  ScrollText,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { ApiError } from "@/lib/http";
import { useAdminStore } from "./AdminStoreProvider";
import { BrandLogo } from "@/components/shared/BrandLogo";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/posts", label: "Articles", icon: FileText, exact: false },
  { href: "/admin/performance", label: "Performance", icon: BarChart3, exact: false },
  { href: "/admin/categories", label: "Categories", icon: FolderTree, exact: false },
  { href: "/admin/ads", label: "Ad Slots", icon: Megaphone, exact: false },
  { href: "/admin/subscribers", label: "Subscribers", icon: Mail, exact: false },
  { href: "/admin/pages", label: "Static Pages", icon: ScrollText, exact: false },
  { href: "/admin/users", label: "Team & Roles", icon: Users, exact: false },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading: authLoading, isStaff, login, logout } = useAuth();
  const { apiConnected, dataReady, hydrated, loading: storeLoading, refreshAll } = useAdminStore();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      if (err instanceof ApiError) {
        setLoginError(err.message);
      } else {
        setLoginError(
          "Cannot connect to Go Backend API. Check that MySQL & Go API containers are running."
        );
      }
    } finally {
      setLoggingIn(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f4f4] font-ui text-sm text-[#666666]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#504bdc]" />
        Checking newsroom session...
      </div>
    );
  }

  if (!user || !isStaff) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f4f4] px-4 py-12">
        <div className="w-full max-w-md border border-[#e2e2e2] bg-white p-8 shadow-sm sm:p-10">
          <div className="flex items-center gap-2">
            <BrandLogo className="w-[220px]" />
            <span className="bg-[#e4a41e] px-2 py-0.5 font-ui text-[10px] font-extrabold uppercase tracking-wider text-black">
              CMS
            </span>
          </div>

          <h1 className="mt-5 font-display text-2xl font-black text-black">
            Admin Console Sign In
          </h1>
          <p className="mt-1.5 font-ui text-xs leading-relaxed text-[#666666]">
            {user && !isStaff
              ? `Signed in as ${user.email} (reader). An admin, editor, or author account is required.`
              : "Authenticate with the Golang REST API to manage articles, categories, ads, and users in MySQL."}
          </p>

          {loginError && (
            <div className="mt-4 flex items-start gap-2 border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <Link href="/forgot-password" className="mt-4 inline-block font-ui text-xs font-semibold text-[#504bdc] hover:text-black">Forgot password?</Link>
          <form onSubmit={handleAdminSignIn} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block font-ui text-xs font-bold uppercase tracking-wider text-black">
                Staff Email
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 w-full border border-[#d8d8d8] px-3.5 font-ui text-sm outline-none focus:border-[#504bdc]"
              />
            </div>
            <div>
              <label className="mb-1 block font-ui text-xs font-bold uppercase tracking-wider text-black">
                Password
              </label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 w-full border border-[#d8d8d8] px-3.5 font-ui text-sm outline-none focus:border-[#504bdc]"
              />
            </div>
            <button
              type="submit"
              disabled={loggingIn}
              className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-black font-ui text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#504bdc] disabled:opacity-60"
            >
              {loggingIn ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Lock className="h-3.5 w-3.5" />
              )}
              <span>{loggingIn ? "Signing In..." : "Enter Admin CMS"}</span>
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between border-t border-[#eaeaea] pt-4 font-ui text-xs">
            <Link href="/" className="font-semibold text-[#666666] hover:text-black">
              ← Back to Live Site
            </Link>
            {user && (
              <button
                type="button"
                onClick={() => void logout()}
                className="cursor-pointer font-bold text-red-600 hover:text-black"
              >
                Sign Out
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  const navItems = NAV_ITEMS.filter(({ href }) => {
    if (href === "/admin" || href === "/admin/posts") return true;
    if (href === "/admin/users") return user.system_role === "admin";
    return user.system_role !== "author";
  });
  const hasPageAccess = navItems.some(({ href, exact }) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)
  );

  const sidebarContent = (
    <div className="flex h-full flex-col bg-black text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
        <Link href="/admin" className="flex min-w-0 items-center gap-1.5">
          <BrandLogo onDark className="w-[154px]" />
          <span className="bg-[#e4a41e] px-1.5 py-0.5 font-ui text-[10px] font-extrabold uppercase tracking-wider text-black">
            CMS
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close sidebar"
          className="text-white/70 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="p-4">
        <Link
          href="/admin/posts/new"
          onClick={() => setMobileNavOpen(false)}
          className="flex w-full items-center justify-center gap-2 bg-[#504bdc] py-2.5 font-ui text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#e4a41e] hover:text-black"
        >
          <PenSquare className="h-4 w-4" />
          <span>New Article</span>
        </Link>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileNavOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 font-ui text-sm font-semibold transition-colors ${
                active
                  ? "bg-white text-black"
                  : "text-white/75 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? "text-[#504bdc]" : "text-white/60"}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-white/10 p-4">
        <Link
          href="/account/password"
          onClick={() => setMobileNavOpen(false)}
          className="flex items-center justify-between px-3 py-2 font-ui text-xs text-white/70 transition-colors hover:text-white"
        >
          <span>Change Password</span>
          <Lock className="h-3.5 w-3.5" />
        </Link>
        <Link
          href="/"
          target="_blank"
          className="flex w-full items-center justify-between border border-white/15 px-3 py-2 font-ui text-xs font-semibold text-white/85 transition-colors hover:border-[#e4a41e] hover:text-[#e4a41e]"
        >
          <span>View Live Site</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
        <button
          type="button"
          onClick={() => void refreshAll()}
          className="flex w-full cursor-pointer items-center justify-between px-3 py-2 font-ui text-xs text-white/70 transition-colors hover:text-white"
        >
          <span>Sync From MySQL</span>
          <RefreshCw className={`h-3.5 w-3.5 ${storeLoading ? "animate-spin" : ""}`} />
        </button>
        <button
          type="button"
          onClick={async () => {
            await logout();
            router.push("/login");
          }}
          className="flex w-full cursor-pointer items-center justify-between px-3 py-2 font-ui text-xs text-red-400 transition-colors hover:text-red-300"
        >
          <span>Sign Out</span>
          <LogOut className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f4f4f4] text-black">
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/70 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <div className="w-64" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#e2e2e2] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin menu"
              className="flex h-9 w-9 items-center justify-center border border-[#eaeaea] text-black lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="font-ui text-[11px] font-bold uppercase tracking-widest text-[#504bdc]">
                Editorial Console
              </p>
              <p className="font-display text-sm font-black text-black">
                WonderBuzz365 Admin
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span
              className={`hidden items-center gap-1.5 border px-2.5 py-1 font-mono text-[11px] font-semibold sm:inline-flex ${
                apiConnected
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  apiConnected ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {apiConnected ? "Go API + MySQL Live" : "Newsroom data unavailable"}
            </span>

            <div className="flex items-center gap-2.5">
              {user.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.name}
                  className="h-8 w-8 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-black font-display text-xs font-black text-white">
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="hidden text-right sm:block">
                <p className="font-ui text-xs font-bold leading-none text-black">{user.name}</p>
                <p className="mt-0.5 font-ui text-[11px] uppercase text-[#777777]">
                  {user.system_role}
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {!hasPageAccess ? (
            <p role="alert" className="text-sm text-red-700">Your role does not have access to this section.</p>
          ) : !hydrated ? (
            <p role="status" className="text-sm">Loading newsroom data…</p>
          ) : !dataReady ? (
            <div role="alert" className="space-y-3 text-sm">
              <p>Could not load newsroom data.</p>
              <button type="button" className="underline" onClick={() => void refreshAll()}>Try again</button>
            </div>
          ) : children}
        </main>
      </div>
    </div>
  );
}
