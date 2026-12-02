"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Eye,
  FileText,
  Mail,
  Megaphone,
  PenSquare,
  Star,
  TrendingUp,
} from "lucide-react";
import { useAdminStore } from "@/components/admin/AdminStoreProvider";
import { formatPublishDate, formatViews } from "@/lib/api";

export default function AdminDashboardPage() {
  const { posts, categories, subscribers, adSlots } = useAdminStore();

  const stats = useMemo(() => {
    const published = posts.filter((p) => p.status === "published").length;
    const drafts = posts.filter((p) => p.status === "draft").length;
    const scheduled = posts.filter((p) => p.status === "scheduled").length;
    const totalViews = posts.reduce((sum, p) => sum + p.view_count, 0);
    const activeSubs = subscribers.filter((s) => s.status === "active").length;
    const activeAds = adSlots.filter((a) => a.enabled).length;
    return { published, drafts, scheduled, totalViews, activeSubs, activeAds };
  }, [posts, subscribers, adSlots]);

  const topStories = useMemo(
    () => [...posts].sort((a, b) => b.view_count - a.view_count).slice(0, 5),
    [posts]
  );

  const categoryBreakdown = useMemo(() => {
    const maxCount = Math.max(
      1,
      ...categories.map((c) => posts.filter((p) => p.category.id === c.id).length)
    );
    return categories.map((c) => {
      const count = posts.filter((p) => p.category.id === c.id).length;
      return { ...c, liveCount: count, pct: Math.round((count / maxCount) * 100) };
    });
  }, [categories, posts]);

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-black tracking-tight text-black sm:text-3xl">
            Newsroom Overview
          </h1>
          <p className="mt-1 font-ui text-sm text-[#666666]">
            Monitor publishing activity, reader traffic, newsletter growth, and active ad slots.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/ads"
            className="inline-flex items-center gap-2 border border-[#d8d8d8] bg-white px-4 py-2.5 font-ui text-xs font-bold uppercase tracking-wider text-black transition-colors hover:border-black"
          >
            <Megaphone className="h-3.5 w-3.5 text-[#504bdc]" />
            <span>Manage Ads</span>
          </Link>
          <Link
            href="/admin/posts/new"
            className="inline-flex items-center gap-2 bg-black px-5 py-2.5 font-ui text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#504bdc]"
          >
            <PenSquare className="h-3.5 w-3.5" />
            <span>Write Article</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="border border-[#e5e5e5] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="font-ui text-xs font-bold uppercase tracking-wider text-[#777777]">
              Total Articles
            </span>
            <FileText className="h-4 w-4 text-[#504bdc]" />
          </div>
          <p className="mt-3 font-display text-3xl font-black text-black">{posts.length}</p>
          <p className="mt-1.5 font-ui text-xs text-[#666666]">
            <strong className="text-emerald-700">{stats.published}</strong> live ·{" "}
            <strong className="text-amber-700">{stats.drafts}</strong> draft ·{" "}
            <strong className="text-[#504bdc]">{stats.scheduled}</strong> scheduled
          </p>
        </div>

        <div className="border border-[#e5e5e5] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="font-ui text-xs font-bold uppercase tracking-wider text-[#777777]">
              Total Article Views
            </span>
            <Eye className="h-4 w-4 text-[#e4a41e]" />
          </div>
          <p className="mt-3 font-display text-3xl font-black text-black">
            {stats.totalViews.toLocaleString()}
          </p>
          <p className="mt-1.5 font-ui text-xs text-emerald-700">
            +14.2% vs previous 30 days
          </p>
        </div>

        <div className="border border-[#e5e5e5] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="font-ui text-xs font-bold uppercase tracking-wider text-[#777777]">
              Active Subscribers
            </span>
            <Mail className="h-4 w-4 text-[#504bdc]" />
          </div>
          <p className="mt-3 font-display text-3xl font-black text-black">
            {stats.activeSubs}
          </p>
          <p className="mt-1.5 font-ui text-xs text-[#666666]">
            Out of {subscribers.length} total contacts
          </p>
        </div>

        <div className="border border-[#e5e5e5] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="font-ui text-xs font-bold uppercase tracking-wider text-[#777777]">
              Active Ad Slots
            </span>
            <Megaphone className="h-4 w-4 text-[#e4a41e]" />
          </div>
          <p className="mt-3 font-display text-3xl font-black text-black">
            {stats.activeAds}
            <span className="text-base font-semibold text-[#999999]">/{adSlots.length}</span>
          </p>
          <p className="mt-1.5 font-ui text-xs text-[#666666]">
            Across Homepage, Article &amp; Category
          </p>
        </div>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Recent Articles Table */}
        <div className="border border-[#e5e5e5] bg-white xl:col-span-8">
          <div className="flex items-center justify-between border-b border-[#eaeaea] px-5 py-4">
            <h2 className="font-display text-base font-black text-black">Recent Articles</h2>
            <Link
              href="/admin/posts"
              className="inline-flex items-center gap-1 font-ui text-xs font-bold uppercase tracking-wider text-[#504bdc] hover:text-black"
            >
              Manage all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#eaeaea] bg-[#fafafa] font-ui text-[11px] font-bold uppercase tracking-wider text-[#777777]">
                  <th className="px-5 py-3">Story</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Views</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaeaea] text-sm">
                {posts.slice(0, 7).map((post) => (
                  <tr key={post.id} className="hover:bg-[#fafafa]">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={post.featured_image}
                          alt=""
                          className="h-10 w-14 shrink-0 object-cover bg-[#f4f4f4]"
                        />
                        <div className="min-w-0">
                          <Link
                            href={`/admin/posts/${post.id}`}
                            className="font-display text-sm font-bold text-black hover:text-[#504bdc] line-clamp-1"
                          >
                            {post.title}
                          </Link>
                          <div className="mt-0.5 flex items-center gap-2 font-ui text-[11px] text-[#777777]">
                            <span>{post.author.name}</span>
                            <span>·</span>
                            <span>{formatPublishDate(post.published_at)}</span>
                            {post.is_featured && (
                              <span className="inline-flex items-center gap-0.5 font-bold text-[#e4a41e]">
                                <Star className="h-3 w-3 fill-current" /> Hero
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-ui text-xs font-semibold text-[#504bdc]">
                      {post.category.name}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <StatusBadge status={post.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-ui text-xs font-semibold text-[#444444]">
                      {formatViews(post.view_count)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <Link
                        href={`/admin/posts/${post.id}`}
                        className="font-ui text-xs font-bold text-black underline underline-offset-4 hover:text-[#504bdc]"
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Side: Top Stories + Category Distribution */}
        <div className="space-y-6 xl:col-span-4">
          <div className="border border-[#e5e5e5] bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-black text-black">Top Performing</h2>
              <TrendingUp className="h-4 w-4 text-[#e4a41e]" />
            </div>
            <div className="divide-y divide-[#eaeaea]">
              {topStories.map((story, i) => (
                <Link
                  key={story.id}
                  href={`/admin/posts/${story.id}`}
                  className="group flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <span className="font-display text-lg font-black text-[#e4a41e]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-xs font-bold leading-snug text-black group-hover:text-[#504bdc] line-clamp-2">
                      {story.title}
                    </p>
                    <p className="mt-1 font-ui text-[11px] text-[#777777]">
                      {story.view_count.toLocaleString()} views · {story.category.name}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="border border-[#e5e5e5] bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-black text-black">
                Stories by Section
              </h2>
              <Link
                href="/admin/categories"
                className="font-ui text-xs font-bold text-[#504bdc] hover:text-black"
              >
                Edit
              </Link>
            </div>
            <div className="space-y-3.5">
              {categoryBreakdown.map((cat) => (
                <div key={cat.id}>
                  <div className="mb-1 flex items-center justify-between font-ui text-xs">
                    <span className="font-semibold text-black">{cat.name}</span>
                    <span className="font-bold text-[#666666]">{cat.liveCount}</span>
                  </div>
                  <div className="h-2 w-full bg-[#f0f0f0]">
                    <div
                      className="h-full bg-[#504bdc]"
                      style={{ width: `${cat.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: "published" | "draft" | "scheduled" }) {
  const styles = {
    published: "bg-emerald-50 text-emerald-800 border-emerald-200",
    draft: "bg-amber-50 text-amber-800 border-amber-200",
    scheduled: "bg-indigo-50 text-[#504bdc] border-indigo-200",
  };
  return (
    <span
      className={`inline-block border px-2 py-0.5 font-ui text-[11px] font-bold uppercase tracking-wider ${styles[status]}`}
    >
      {status}
    </span>
  );
}
