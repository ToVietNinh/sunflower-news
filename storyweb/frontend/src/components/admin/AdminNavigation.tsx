"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight, BookOpen, ChartNoAxesColumn, ChevronDown, Ellipsis,
  Feather, Files, FolderOpen, LayoutDashboard, LockKeyhole, LogOut,
  Mail, Megaphone, RefreshCw, Users,
} from "lucide-react";
import { useAuth, type AuthUser } from "@/components/providers/AuthProvider";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { useAdminStore } from "./AdminStoreProvider";

const primary = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/posts", label: "Stories", icon: BookOpen },
  { href: "/admin/categories", label: "Categories", icon: FolderOpen },
];
const secondary = [
  { href: "/admin/pages", label: "Static pages", icon: Files },
  { href: "/admin/performance", label: "Performance", icon: ChartNoAxesColumn },
  { href: "/admin/subscribers", label: "Subscribers", icon: Mail },
  { href: "/admin/ads", label: "Ad slots", icon: Megaphone },
  { href: "/admin/users", label: "Team & roles", icon: Users },
];

const menuRow = "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-sm font-semibold hover:bg-blush focus-visible:bg-blush";
const tab = "relative flex h-full items-center justify-center gap-1 text-xs font-semibold whitespace-nowrap transition-colors hover:text-brand aria-[current]:text-brand aria-[current]:after:absolute aria-[current]:after:inset-x-0 aria-[current]:after:bottom-0 aria-[current]:after:h-[3px] aria-[current]:after:rounded-t-full aria-[current]:after:bg-brand sm:gap-2 sm:text-sm";

function Dropdown({ label, trigger, children, className, current }: {
  label: string;
  trigger: ReactNode;
  children: ReactNode;
  className: string;
  current?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const container = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: Event) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={container} className="relative h-full">
      <button ref={button} type="button" aria-label={label} aria-expanded={open}
        aria-controls={open ? id : undefined} aria-current={current ? "location" : undefined}
        className={`group cursor-pointer ${className}`} onClick={() => setOpen(!open)}>
        {trigger}
      </button>
      {open && (
        <div id={id} className="absolute right-0 top-full z-20 mt-1 max-h-[calc(100dvh-8rem)] w-60 overflow-y-auto rounded-xl border border-night/10 bg-white p-1.5 text-night shadow-xl shadow-night/15"
          onClick={(event) => {
            if ((event.target as Element).closest("a,button")) setOpen(false);
          }}>
          {children}
        </div>
      )}
    </div>
  );
}

export function AdminNavigation({ user, pathname }: { user: AuthUser; pathname: string }) {
  const router = useRouter();
  const { logout } = useAuth();
  const { apiConnected, loading, refreshAll } = useAdminStore();
  const active = (href: string) => pathname === href || (href !== "/admin" && pathname.startsWith(href + "/"));
  const status = loading ? "Refreshing" : apiConnected ? "Connected" : "Offline";
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();

  const reload = (
    <button type="button" disabled={loading} onClick={() => void refreshAll()} title="Reload data"
      aria-label={`${status}. Reload data`}
      className="flex min-h-11 cursor-pointer items-center gap-2 px-3 text-xs font-semibold text-night/70 transition-colors hover:text-brand disabled:cursor-wait lg:px-0">
      <span className={`size-2 rounded-full ${loading ? "bg-gold" : apiConnected ? "bg-emerald-600" : "bg-amber-600"}`} />
      {status}
      <RefreshCw size={15} className={`ml-1 ${loading ? "motion-safe:animate-spin" : ""}`} />
    </button>
  );

  function sectionLink({ href, label, icon: Icon }: typeof primary[number], inMenu = false) {
    return (
      <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
        className={inMenu ? `${menuRow} aria-[current]:bg-blush aria-[current]:text-brand` : tab}>
        <Icon aria-hidden size={17} className={inMenu ? "" : "hidden min-[390px]:block lg:hidden xl:block"} />
        {label}
      </Link>
    );
  }

  return (
    <header className="sticky top-0 z-30 bg-white font-ui shadow-[0_1px_0_rgba(42,22,36,0.10)]">
      <div className="relative z-10 bg-night text-white">
        <div className="mx-auto flex h-16 max-w-[1480px] items-center gap-2 px-4 min-[360px]:gap-3 sm:h-[76px] sm:gap-6 sm:px-6 lg:px-8">
          <Link href="/admin" className="mr-auto flex items-center gap-4">
            <BrandLogo onDark className="text-lg min-[360px]:text-[21px] sm:text-[28px]" />
            <span className="hidden border-l border-white/25 pl-4 text-[11px] font-bold tracking-[0.2em] text-white/75 sm:block">STUDIO</span>
          </Link>
          <Link href="/" target="_blank" rel="noopener noreferrer"
            className="hidden items-center gap-1.5 text-sm font-semibold text-white/85 hover:text-gold sm:flex">
            View site <ArrowUpRight size={16} />
          </Link>
          <Link href="/admin/posts/new"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-gold px-3 text-sm font-bold text-night transition-colors hover:bg-amber-300 sm:px-4">
            <Feather size={17} aria-hidden className="hidden min-[360px]:block" /> New story
          </Link>
          <div className="h-10 sm:border-l sm:border-white/20 sm:pl-6">
            <Dropdown label={`Account for ${user.name}`} className="flex h-full items-center gap-2.5 rounded-full"
              trigger={<>
                {user.avatar_url ? (
                  <img src={user.avatar_url} alt="" className="size-9 rounded-full object-cover ring-1 ring-white/30" />
                ) : (
                  <span className="grid size-9 place-items-center rounded-full bg-blush text-sm font-bold text-brand">{initials}</span>
                )}
                <span className="hidden max-w-40 text-left md:block">
                  <span className="block truncate text-sm font-bold">{user.name}</span>
                  <span className="block text-xs text-white/70 capitalize">{user.system_role}</span>
                </span>
                <ChevronDown size={16} className="hidden text-white/75 transition-transform group-aria-expanded:rotate-180 sm:block" />
              </>}>
              <div className="mb-1 border-b border-night/10 px-3 py-2 md:hidden">
                <p className="truncate text-sm font-bold">{user.name}</p>
                <p className="text-xs text-night/70 capitalize">{user.system_role}</p>
              </div>
              <Link href="/" target="_blank" rel="noopener noreferrer" className={`${menuRow} sm:hidden`}>
                <ArrowUpRight size={16} /> View site
              </Link>
              <Link href="/account/password" className={menuRow}><LockKeyhole size={16} /> Change password</Link>
              <button type="button" className={`${menuRow} text-brand`} onClick={async () => {
                await logout();
                router.push("/login");
              }}>
                <LogOut size={16} /> Sign out
              </button>
            </Dropdown>
          </div>
        </div>
      </div>

      <nav aria-label="Administration"
        className="mx-auto flex h-12 max-w-[1480px] items-center justify-between px-4 text-night/70 sm:h-14 sm:justify-start sm:gap-7 sm:px-6 lg:gap-5 lg:px-8 xl:gap-7">
        {primary.map(item => sectionLink(item))}
        <div className="hidden lg:contents">
          {secondary.map(item => sectionLink(item))}
          <div className="ml-auto">{reload}</div>
        </div>
        <div className="h-full lg:hidden">
          <Dropdown label="More sections" current={secondary.some(item => active(item.href))} className={tab}
            trigger={<><Ellipsis size={17} aria-hidden /> More</>}>
            {secondary.map(item => sectionLink(item, true))}
            <div className="mt-1 border-t border-night/10">{reload}</div>
          </Dropdown>
        </div>
      </nav>
    </header>
  );
}
