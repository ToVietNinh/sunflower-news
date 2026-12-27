"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, ChevronDown, CircleDashed, Clock, TrendingUp, XCircle } from "lucide-react";
import type { AuthorPerformance, KpiStatus } from "./types";
import { formatDuration, formatNumber } from "./types";

const STATUS: Record<KpiStatus, { label: string; icon: typeof Clock; className: string }> = {
  achieved: { label: "Achieved", icon: CheckCircle2, className: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  on_track: { label: "On track", icon: TrendingUp, className: "border-indigo-200 bg-indigo-50 text-[#504bdc]" },
  behind: { label: "Behind", icon: AlertTriangle, className: "border-amber-200 bg-amber-50 text-amber-800" },
  missed: { label: "Missed", icon: XCircle, className: "border-red-200 bg-red-50 text-red-700" },
  pending: { label: "Needs traffic data", icon: Clock, className: "border-[#dddddd] bg-[#f4f4f4] text-[#555555]" },
  none: { label: "No target", icon: CircleDashed, className: "border-[#dddddd] bg-white text-[#666666]" },
};

function Progress({ value, target, label }: { value: number | null; target: number; label: string }) {
  const percent = target > 0 && value !== null ? Math.round((value * 100) / target) : null;
  return (
    <div className="min-w-32">
      <p className="whitespace-nowrap font-ui text-xs tabular-nums text-[#666666]">
        <strong className="text-sm text-black">{formatNumber(value)}</strong>
        {target > 0 && <> / {formatNumber(target)}</>}
        {percent !== null && <span className="float-right pl-3">{percent}%</span>}
      </p>
      {percent !== null && (
        <div
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.min(100, percent)}
          aria-valuetext={`${percent}% of target`}
          className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#e3e2fa]"
        >
          <div className="h-full rounded-full bg-[#504bdc]" style={{ width: `${Math.min(100, percent)}%` }} />
        </div>
      )}
    </div>
  );
}

export function KpiTable({ authors, onEdit }: {
  authors: AuthorPerformance[];
  onEdit?: (author: AuthorPerformance) => void;
}) {
  const [openId, setOpenId] = useState<number | null>(null);
  const rows = [...authors].sort((a, b) => (b.views ?? 0) - (a.views ?? 0) || b.articles - a.articles || a.name.localeCompare(b.name));

  return (
    <div className="relative overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-[#eaeaea] bg-[#fafafa] font-ui text-xs font-bold text-[#666666]">
            <th scope="col" className="px-5 py-3">Team member</th>
            <th scope="col" className="px-4 py-3">KPI</th>
            <th scope="col" className="px-4 py-3">Articles</th>
            <th scope="col" className="px-4 py-3">Views</th>
            <th scope="col" className="px-4 py-3 text-right">Time per view</th>
            <th scope="col" className="px-4 py-3 text-right">Previous month</th>
            <th scope="col" className="px-5 py-3 text-right"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#eaeaea] font-ui text-sm">
          {rows.length === 0 && (
            <tr><td colSpan={7} className="py-12 text-center text-[#666666]">No team activity this month.</td></tr>
          )}
          {rows.map((author) => {
            const status = STATUS[author.kpi_status];
            const Icon = status.icon;
            const previous = author.history[author.history.length - 2];
            const open = openId === author.id;
            return (
              <Fragment key={author.id}>
                <tr>
                  <th scope="row" className="px-5 py-3.5 font-normal">
                    <span className="flex items-center gap-3">
                      {author.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={author.avatar_url} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                      ) : (
                        <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-black text-xs font-bold text-white">
                          {author.name.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="block whitespace-nowrap font-bold text-black">{author.name}</span>
                        <span className="block text-xs text-[#666666]">{author.role}</span>
                      </span>
                    </span>
                  </th>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap border px-2 py-0.5 text-xs font-bold ${status.className}`}>
                      <Icon aria-hidden="true" className="h-3.5 w-3.5" /> {status.label}
                    </span>
                  </td>
                  <td className="px-4 py-3.5"><Progress value={author.articles} target={author.article_target} label={`${author.name}, article target`} /></td>
                  <td className="px-4 py-3.5"><Progress value={author.views} target={author.view_target} label={`${author.name}, view target`} /></td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums">{formatDuration(author.engagement_seconds_per_view)}</td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs tabular-nums text-[#555555]">
                    {formatNumber(previous.articles)} {previous.articles === 1 ? "article" : "articles"}<br />
                    {formatNumber(previous.views)} views
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right text-xs font-bold">
                    {onEdit && author.system_role !== "reader" && (
                      <button type="button" onClick={() => onEdit(author)} aria-label={`Set targets for ${author.name}`} className="mr-4 cursor-pointer underline underline-offset-4 hover:text-[#504bdc]">
                        Set targets
                      </button>
                    )}
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-label={`Details for ${author.name}`}
                      onClick={() => setOpenId(open ? null : author.id)}
                      className="inline-flex cursor-pointer items-center gap-1 hover:text-[#504bdc]"
                    >
                      Details <ChevronDown aria-hidden="true" className={`h-3.5 w-3.5 ${open ? "rotate-180" : ""}`} />
                    </button>
                  </td>
                </tr>
                {open && (
                  <tr className="bg-[#fafafa]">
                    <td colSpan={7} className="px-5 py-5">
                      <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
                        <dl className="grid h-fit grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-xs tabular-nums">
                          <dt className="text-[#666666]">Published, all time</dt><dd className="text-right font-bold">{formatNumber(author.total_published)}</dd>
                          <dt className="text-[#666666]">Scheduled now</dt><dd className="text-right font-bold">{formatNumber(author.scheduled)}</dd>
                          <dt className="text-[#666666]">Drafts now</dt><dd className="text-right font-bold">{formatNumber(author.drafts)}</dd>
                          <dt className="text-[#666666]">Views from this month’s articles</dt><dd className="text-right font-bold">{formatNumber(author.new_article_views)}</dd>
                        </dl>
                        <div>
                          <h3 className="text-xs font-bold text-black">Most-viewed articles this month</h3>
                          {author.top_articles.length === 0 ? (
                            <p className="mt-2 text-xs text-[#666666]">{author.views === null ? "Traffic data is not available." : "No recorded views this month."}</p>
                          ) : (
                            <ol className="mt-2 divide-y divide-[#eaeaea] text-xs">
                              {author.top_articles.map((article) => (
                                <li key={article.id} className="flex justify-between gap-4 py-2">
                                  <Link href={`/admin/posts/${article.id}`} className="min-w-0 truncate hover:text-[#504bdc] hover:underline">{article.title}</Link>
                                  <span className="shrink-0 tabular-nums">{formatNumber(article.views)}</span>
                                </li>
                              ))}
                            </ol>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
