"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { clientApiFetch } from "@/lib/http";
import type { AdminPost } from "@/components/admin/AdminStoreProvider";

interface PreviousPartPickerProps {
  /** The story being edited, which cannot continue itself. */
  postId?: number;
  /** Parts of one story share a language. */
  language: string;
  value: number;
  onChange: (id: number) => void;
}

const inputClass = "h-10 w-full border border-[#d8d8d8] px-3 font-ui text-sm outline-none focus:border-brand";

export function PreviousPartPicker({ postId, language, value, onChange }: PreviousPartPickerProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [found, setFound] = useState<{ key: string; posts: AdminPost[]; failed?: boolean }>();
  const [selected, setSelected] = useState<{ id: number; title: string }>();

  useEffect(() => {
    if (!value || selected?.id === value) return;
    let current = true;
    clientApiFetch<AdminPost>(`/api/v1/admin/posts/${value}`)
      .then(({ data }) => current && setSelected({ id: value, title: data.title }))
      .catch(() => current && setSelected({ id: value, title: `Story ${value}` }));
    return () => {
      current = false;
    };
  }, [value, selected]);

  const key = new URLSearchParams({ limit: "8", language, q: query.trim() }).toString();
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      clientApiFetch<AdminPost[]>(`/api/v1/admin/posts?${key}`, { signal: controller.signal })
        .then(({ data }) => setFound({ key, posts: data }))
        .catch(() => !controller.signal.aborted && setFound({ key, posts: [], failed: true }));
    }, 200);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [open, key]);

  if (value) {
    return (
      <div className="flex items-start justify-between gap-3 border border-[#d8d8d8] bg-blush p-3">
        <span className="min-w-0 break-words font-ui text-sm font-semibold">
          {selected?.id === value ? selected.title : "Loading…"}
        </span>
        <button type="button" onClick={() => onChange(0)} aria-label="Remove the previous part" className="shrink-0 cursor-pointer p-0.5 hover:text-red-600">
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  const loading = found?.key !== key;
  const choices = loading ? [] : found.posts.filter((post) => post.id !== postId);
  return (
    <div>
      <input
        id="previous-part"
        type="search"
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        // Enter would otherwise save the whole story.
        onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
        placeholder="Search for the earlier part by title"
        className={inputClass}
      />
      {open && (
        <ul className="max-h-64 overflow-y-auto border border-t-0 border-[#d8d8d8]">
          {choices.map((post) => (
            <li key={post.id} className="border-b border-hairline last:border-b-0">
              <button
                type="button"
                onClick={() => {
                  setSelected({ id: post.id, title: post.title });
                  setOpen(false);
                  setQuery("");
                  onChange(post.id);
                }}
                className="w-full cursor-pointer px-3 py-2 text-left font-ui text-sm hover:bg-blush"
              >
                {post.title}
                {post.status !== "published" && <span className="text-[#777777]"> ({post.status})</span>}
              </button>
            </li>
          ))}
          {choices.length === 0 && (
            <li className="px-3 py-2 font-ui text-sm text-[#666666]">
              {loading ? "Searching…" : found.failed ? "The stories could not be loaded." : "No story in this language matches."}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
