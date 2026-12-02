"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { clientApiFetch } from "@/lib/http";

const STORAGE_KEY = "sunflower_news_bookmarks_v1";

interface BookmarkContextValue {
  bookmarkedIds: number[];
  isBookmarked: (id: number) => boolean;
  toggleBookmark: (id: number, title?: string) => void;
  clearBookmarks: () => void;
  hydrated: boolean;
}

const BookmarkContext = createContext<BookmarkContextValue | null>(null);

export function BookmarkProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [bookmarkedIds, setBookmarkedIds] = useState<number[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<{ message: string; saved: boolean } | null>(null);

  // Hydrate initial bookmarks from localStorage
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setBookmarkedIds(parsed.filter((n): n is number => typeof n === "number"));
          }
        }
      } catch {
        // Ignore storage errors
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // When authenticated with Go backend, sync local bookmarks with MySQL
  useEffect(() => {
    if (!hydrated || !user) return;
    let cancelled = false;

    const syncWithServer = async () => {
      try {
        let localIds: number[] = [];
        try {
          const raw = window.localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              localIds = parsed.filter((n): n is number => typeof n === "number");
            }
          }
        } catch {
          // ignore
        }

        const res =
          localIds.length > 0
            ? await clientApiFetch<{ post_ids: number[] }>("/api/v1/bookmarks/sync", {
                method: "POST",
                body: JSON.stringify({ post_ids: localIds }),
              })
            : await clientApiFetch<{ post_ids: number[] }>("/api/v1/bookmarks");

        if (!cancelled && Array.isArray(res.data?.post_ids)) {
          setBookmarkedIds(res.data.post_ids);
          try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data.post_ids));
          } catch {
            // ignore
          }
        }
      } catch {
        // Backend offline -> stay on localStorage seamlessly
      }
    };

    void syncWithServer();
    return () => {
      cancelled = true;
    };
  }, [hydrated, user]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const toggleBookmark = useCallback(
    (id: number, title?: string) => {
      setBookmarkedIds((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((item) => item !== id) : [id, ...prev];
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore quota errors
        }
        setToast({
          saved: !exists,
          message: exists
            ? "Removed from Favorite Articles"
            : title
              ? `Saved “${title.slice(0, 44)}${title.length > 44 ? "…" : ""}”`
              : "Saved to Favorite Articles",
        });
        return next;
      });

      if (user) {
        void clientApiFetch(`/api/v1/bookmarks/${id}/toggle`, { method: "POST" }).catch(() => {
          // Keep optimistic local state if network hiccups
        });
      }
    },
    [user]
  );

  const clearBookmarks = useCallback(() => {
    const previousIds = [...bookmarkedIds];
    setBookmarkedIds([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    if (user) {
      for (const id of previousIds) {
        void clientApiFetch(`/api/v1/bookmarks/${id}/toggle`, { method: "POST" }).catch(() => {});
      }
    }
  }, [bookmarkedIds, user]);

  const isBookmarked = useCallback(
    (id: number) => bookmarkedIds.includes(id),
    [bookmarkedIds]
  );

  return (
    <BookmarkContext.Provider
      value={{ bookmarkedIds, isBookmarked, toggleBookmark, clearBookmarks, hydrated }}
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
