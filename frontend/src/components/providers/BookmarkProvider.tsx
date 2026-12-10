"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { clientApiFetch } from "@/lib/http";

const GUEST_KEY = "sunflower_news_guest_bookmarks";
const LEGACY_KEY = "sunflower_news_bookmarks_v1";

interface BookmarkContextValue {
  bookmarkedIds: number[];
  isBookmarked: (id: number) => boolean;
  toggleBookmark: (id: number, title?: string) => void;
  clearBookmarks: () => void;
  hydrated: boolean;
  loadError: string;
  hasBrowserBookmarks: boolean;
  importBrowserBookmarks: () => void;
}

const BookmarkContext = createContext<BookmarkContextValue | null>(null);

function readBookmarks(key: string): number[] {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(raw)
      ? [...new Set(raw.filter((id): id is number => Number.isSafeInteger(id) && id > 0))]
      : [];
  } catch {
    return [];
  }
}

function writeGuestBookmarks(ids: number[]) {
  try {
    window.localStorage.setItem(GUEST_KEY, JSON.stringify(ids));
  } catch {
    // The reading list remains available in this tab.
  }
}

export function BookmarkProvider({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  return (
    <BookmarkSession key={user?.id ?? "guest"} signedIn={Boolean(user)} loadingAccount={loading}>
      {children}
    </BookmarkSession>
  );
}

function BookmarkSession({
  children,
  signedIn,
  loadingAccount,
}: {
  children: React.ReactNode;
  signedIn: boolean;
  loadingAccount: boolean;
}) {
  const [bookmarkedIds, setBookmarkedIds] = useState<number[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [hasBrowserBookmarks, setHasBrowserBookmarks] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState<{ message: string; saved: boolean } | null>(null);
  const pending = useRef(false);
  const activeSession = useRef<AbortController | null>(null);

  useEffect(() => {
    if (loadingAccount) return;
    const controller = new AbortController();
    activeSession.current = controller;
    const timer = setTimeout(async () => {
      const guest = readBookmarks(GUEST_KEY);
      setHasBrowserBookmarks(readBookmarks(LEGACY_KEY).length > 0 || (signedIn && guest.length > 0));
      try {
        const ids = signedIn
          ? (await clientApiFetch<{ post_ids: number[] }>("/api/v1/bookmarks", { signal: controller.signal })).data.post_ids
          : guest;
        if (!controller.signal.aborted) setBookmarkedIds(ids);
      } catch {
        if (!controller.signal.aborted) setLoadError("Could not load your saved articles.");
      } finally {
        if (!controller.signal.aborted) setHydrated(true);
      }
    }, 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [signedIn, loadingAccount]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  async function update(action: (signal: AbortSignal) => Promise<void>) {
    const signal = activeSession.current?.signal;
    if (!signal || signal.aborted || !hydrated || pending.current || loadError) return;
    pending.current = true;
    try {
      await action(signal);
    } catch {
      if (!signal.aborted) setToast({ message: "Could not update the reading list. Try again.", saved: false });
    } finally {
      pending.current = false;
    }
  }

  function toggleBookmark(id: number, title?: string) {
    void update(async (signal) => {
      let saved = !bookmarkedIds.includes(id);
      if (signedIn) {
        const res = await clientApiFetch<{ saved: boolean }>(`/api/v1/bookmarks/${id}`, {
          method: "PUT",
          body: JSON.stringify({ saved }),
          signal,
        });
        signal.throwIfAborted();
        saved = res.data.saved;
      }
      const next = saved ? [id, ...bookmarkedIds] : bookmarkedIds.filter((item) => item !== id);
      if (!signedIn) writeGuestBookmarks(next);
      setBookmarkedIds(next);
      setToast({
        saved,
        message: saved
          ? title ? `Saved “${title.slice(0, 44)}${title.length > 44 ? "…" : ""}”` : "Saved to Favorite Articles"
          : "Removed from Favorite Articles",
      });
    });
  }

  function clearBookmarks() {
    void update(async (signal) => {
      if (signedIn) {
        await clientApiFetch("/api/v1/bookmarks", { method: "DELETE", signal });
        signal.throwIfAborted();
      } else {
        writeGuestBookmarks([]);
      }
      setBookmarkedIds([]);
    });
  }

  function importBrowserBookmarks() {
    void update(async (signal) => {
      const legacy = readBookmarks(LEGACY_KEY);
      if (signedIn) {
        const ids = [...new Set([...readBookmarks(GUEST_KEY), ...legacy])];
        let saved = bookmarkedIds;
        for (let start = 0; start < ids.length; start += 100) {
          const res = await clientApiFetch<{ post_ids: number[] }>("/api/v1/bookmarks/sync", {
            method: "POST",
            body: JSON.stringify({ post_ids: ids.slice(start, start + 100) }),
            signal,
          });
          signal.throwIfAborted();
          saved = res.data.post_ids;
          setBookmarkedIds(saved);
        }
        writeGuestBookmarks(readBookmarks(GUEST_KEY).filter((id) => !ids.includes(id)));
      } else {
        const next = [...new Set([...bookmarkedIds, ...legacy])];
        writeGuestBookmarks(next);
        setBookmarkedIds(next);
      }
      try {
        window.localStorage.removeItem(LEGACY_KEY);
      } catch {
        // Imported bookmarks are already saved.
      }
      setHasBrowserBookmarks(false);
    });
  }

  const isBookmarked = (id: number) => bookmarkedIds.includes(id);

  return (
    <BookmarkContext.Provider
      value={{ bookmarkedIds, isBookmarked, toggleBookmark, clearBookmarks, hydrated, loadError, hasBrowserBookmarks, importBrowserBookmarks }}
    >
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 right-5 z-50 flex items-center gap-3 border border-white/15 bg-black px-4 py-3 text-sm text-white shadow-2xl transition-all"
        >
          <Bookmark
            className={`h-4 w-4 shrink-0 ${
              toast.saved ? "fill-[#e4a41e] text-[#e4a41e]" : "text-white/60"
            }`}
          />
          <span className="font-ui font-medium">{toast.message}</span>
          {toast.saved && (
            <Link
              href="/bookmarks"
              className="ml-1 border-l border-white/20 pl-3 font-ui text-xs font-bold uppercase tracking-wider text-[#e4a41e] hover:underline"
            >
              View All
            </Link>
          )}
        </div>
      )}
    </BookmarkContext.Provider>
  );
}

export function useBookmarks() {
  const ctx = useContext(BookmarkContext);
  if (!ctx) {
    throw new Error("useBookmarks must be used inside BookmarkProvider");
  }
  return ctx;
}
