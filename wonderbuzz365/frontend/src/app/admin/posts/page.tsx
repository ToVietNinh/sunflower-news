"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  PenSquare,
  Play,
  Search,
  Star,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import { useAdminStore, type AdminPost, type PostStatus } from "@/components/admin/AdminStoreProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { clientApiFetch } from "@/lib/http";
import { formatPublishDate, formatViews } from "@/lib/api";

export default function AdminPostsPage() {
  const { categories, stats, updatePostQuick, deletePost } = useAdminStore();
  const { user } = useAuth();
  const isAuthor = user?.system_role === "author";
  const canEdit = (post: AdminPost) => !isAuthor || post.author.id === user.id;
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | PostStatus>("all");
  const [catFilter, setCatFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [savingPost, setSavingPost] = useState<number | null>(null);
  const [result, setResult] = useState<{ key: string; posts: AdminPost[]; totalPages: number; error?: string }>();
  const params = new URLSearchParams({ page: String(page), limit: "20", q: query.trim() });
  if (statusFilter !== "all") params.set("status", statusFilter);
  if (catFilter !== "all") params.set("category", catFilter);
  const url = `/api/v1/admin/posts?${params}`;
  const key = `${url}:${revision}`;
  const pending = result?.key !== key;
  const filtered = pending ? [] : result.posts;
  const pages = pending ? page : result.totalPages;
  const counts = {
    all: stats?.total_posts ?? 0,
    published: stats?.published_posts ?? 0,
    draft: stats?.draft_posts ?? 0,
    scheduled: stats?.scheduled_posts ?? 0,
  };

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void clientApiFetch<AdminPost[]>(url, { signal: controller.signal }).then((res) => {
        if (controller.signal.aborted) return;
        const totalPages = res.meta?.total_pages ?? 1;
        if (page > totalPages) setPage(totalPages);
        setResult({ key, posts: res.data, totalPages });
      }).catch(() => {
        if (!controller.signal.aborted) {
          setResult({ key, posts: [], totalPages: page, error: "Could not load articles." });
        }
      });
    }, query.trim() ? 180 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [url, key, page, query]);

  async function quickUpdate(post: AdminPost, patch: Partial<AdminPost>) {
    setSavingPost(post.id);
    try {
      if (await updatePostQuick(post, patch)) setRevision((previous) => previous + 1);
    } finally {
      setSavingPost(null);
    }
  }

  async function removePost(post: AdminPost) {
    if (!window.confirm(`Delete “${post.title}”? This cannot be undone.`)) return;
    setSavingPost(post.id);
    try {
      if (await deletePost(post.id)) setRevision((previous) => previous + 1);
    } finally {
      setSavingPost(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-black text-black sm:text-3xl">Articles</h1>
          <p className="mt-1 font-ui text-sm text-[#666666]">
            Create, edit, schedule, and pin stories across all editorial sections.
          </p>
        </div>
        <Link
          href="/admin/posts/new"
          className="inline-flex items-center gap-2 bg-[#504bdc] px-5 py-2.5 font-ui text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-black"
        >
          <PenSquare className="h-4 w-4" />
          <span>New Article</span>
        </Link>
      </div>

      {/* Filters Bar */}
      <div className="border border-[#e5e5e5] bg-white p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(["all", "published", "draft", "scheduled"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => { setStatusFilter(st); setPage(1); }}
                className={`cursor-pointer border px-3 py-1.5 font-ui text-xs font-bold uppercase tracking-wider transition-colors ${
                  statusFilter === st
                    ? "border-black bg-black text-white"
                    : "border-[#e2e2e2] bg-[#fafafa] text-[#555555] hover:border-black"
                }`}
              >
                {st} ({counts[st]})
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center border border-[#d8d8d8] bg-white px-3">
              <Search className="h-4 w-4 text-[#888888]" />
              <input
                type="text"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                placeholder="Search article content…"
                className="h-9 w-52 bg-transparent pl-2 font-ui text-xs outline-none"
              />
            </div>

            <select
              value={catFilter}
              onChange={(e) => { setCatFilter(e.target.value); setPage(1); }}
              className="h-9 border border-[#d8d8d8] bg-white px-3 font-ui text-xs font-semibold outline-none"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Articles Table */}
      <div className="border border-[#e5e5e5] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-[#eaeaea] bg-[#fafafa] font-ui text-[11px] font-bold uppercase tracking-wider text-[#777777]">
                <th className="px-5 py-3">Headline</th>
                <th className="px-4 py-3">Section</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Flags</th>
                <th className="px-4 py-3 text-right">Views</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eaeaea] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center font-ui text-sm text-[#777777]">
                    {pending ? "Loading articles…" : result.error ?? "No articles match your current filters."}
                  </td>
                </tr>
              ) : (
                filtered.map((post) => (
                  <tr key={post.id} className="hover:bg-[#fafafa]">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative h-11 w-16 shrink-0 overflow-hidden bg-[#f4f4f4]">
                          <img
                            src={post.featured_image}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                          {post.format === "video" && (
                            <span className="absolute bottom-1 left-1 flex h-4 w-4 items-center justify-center rounded-full bg-black/80 text-[#e4a41e]">
                              <Play className="h-2.5 w-2.5 fill-current" />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 max-w-md">
                          <Link
                            href={`/admin/posts/${post.id}`}
                            className="font-display text-sm font-bold text-black hover:text-[#504bdc] line-clamp-1"
                          >
                            {post.title}
                          </Link>
                          <p className="mt-0.5 font-ui text-[11px] text-[#777777]">
                            {post.author.name} · {formatPublishDate(post.published_at)} ·{" "}
                            {post.reading_time_min} min
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 font-ui text-xs font-semibold text-[#504bdc]">
                      {post.category.name}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5">
                      <select
                        value={post.status}
                        disabled={savingPost !== null || !canEdit(post) || (isAuthor && post.status === "published")}
                        onChange={(e) =>
                          void quickUpdate(post, { status: e.target.value as PostStatus })
                        }
                        className="cursor-pointer border border-[#dddddd] bg-white px-2 py-1 font-ui text-xs font-bold uppercase outline-none focus:border-[#504bdc]"
                      >
                        <option value="published">Published</option>
                        <option value="draft">Draft</option>
                        {post.status === "scheduled" && <option value="scheduled">Scheduled</option>}
                      </select>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          title="Toggle Hero Featured"
                          disabled={!canEdit(post) || savingPost !== null}
                          onClick={() =>
                            void quickUpdate(post, { is_featured: !post.is_featured })
                          }
                          className={`inline-flex cursor-pointer items-center gap-1 border px-2 py-1 font-ui text-[10px] font-bold uppercase ${
                            post.is_featured
                              ? "border-[#e4a41e] bg-[#e4a41e] text-black"
                              : "border-[#e2e2e2] bg-white text-[#888888] hover:border-black"
                          }`}
                        >
                          <Star className="h-3 w-3" /> Hero
                        </button>
                        <button
                          type="button"
                          title="Toggle Recommended Tab"
                          disabled={!canEdit(post) || savingPost !== null}
                          onClick={() =>
                            void quickUpdate(post, {
                              is_recommended: !post.is_recommended,
                            })
                          }
                          className={`inline-flex cursor-pointer items-center gap-1 border px-2 py-1 font-ui text-[10px] font-bold uppercase ${
                            post.is_recommended
                              ? "border-[#504bdc] bg-[#504bdc] text-white"
                              : "border-[#e2e2e2] bg-white text-[#888888] hover:border-black"
                          }`}
                        >
                          <ThumbsUp className="h-3 w-3" /> Rec
                        </button>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-ui text-xs font-semibold text-[#444444]">
                      {formatViews(post.view_count)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-3">
                        {canEdit(post) && (
                          <Link
                            href={`/admin/posts/${post.id}`}
                            className="font-ui text-xs font-bold text-black underline underline-offset-4 hover:text-[#504bdc]"
                          >
                            Edit
                          </Link>
                        )}
                        <Link
                          href={`/${post.slug}`}
                          target="_blank"
                          title="Preview on live site"
                          className="text-[#777777] hover:text-black"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                        {canEdit(post) && (
                          <button
                            type="button"
                            title="Delete article"
                            disabled={savingPost !== null}
                            onClick={() => void removePost(post)}
                            className="cursor-pointer text-[#888888] hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <nav aria-label="Article pages" className="flex items-center justify-end gap-4 border-t p-4 text-sm">
          <button type="button" disabled={pending || page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {pages}</span>
          <button type="button" disabled={pending || page >= pages} onClick={() => setPage(page + 1)}>Next</button>
        </nav>
      </div>
    </div>
  );
}
