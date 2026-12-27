"use client";

import { useEffect, useState } from "react";
import { useAdminStore } from "@/components/admin/AdminStoreProvider";
import { ComparisonBars } from "@/components/admin/performance/ComparisonBars";
import { KpiTable } from "@/components/admin/performance/KpiTable";
import { TargetForm, type TargetInput } from "@/components/admin/performance/TargetForm";
import { TrendChart, type CompareSlots } from "@/components/admin/performance/TrendChart";
import {
  formatDuration,
  formatNumber,
  monthLabel,
  type AuthorPerformance,
  type KpiStatus,
  type PerformanceReport,
} from "@/components/admin/performance/types";
import { useAuth } from "@/components/providers/AuthProvider";
import { ApiError, clientApiFetch } from "@/lib/http";

const MONTH_CHOICES = 24;

function recentMonths(current: string) {
  const [year, month] = current.split("-").map(Number);
  return Array.from({ length: MONTH_CHOICES }, (_, index) =>
    new Date(Date.UTC(year, month - 1 - index)).toISOString().slice(0, 7));
}

function topThree(authors: AuthorPerformance[]): CompareSlots {
  const ranked = [...authors].sort((a, b) => (b.views ?? 0) - (a.views ?? 0) || b.articles - a.articles);
  return [0, 1, 2].map((index) => ranked[index]?.id ?? null);
}

export default function AdminPerformancePage() {
  const { user } = useAuth();
  const { notify } = useAdminStore();
  const canSetTargets = user?.system_role === "admin" || user?.system_role === "author";
  const [month, setMonth] = useState("");
  const [revision, setRevision] = useState(0);
  const [report, setReport] = useState<PerformanceReport>();
  const [settled, setSettled] = useState<{ key: string; error?: string }>();
  const [slots, setSlots] = useState<CompareSlots>();
  const [editing, setEditing] = useState<{ author?: AuthorPerformance }>();
  const key = `${month}:${revision}`;
  const loading = settled?.key !== key;

  useEffect(() => {
    const controller = new AbortController();
    void clientApiFetch<PerformanceReport>(`/api/v1/admin/performance${month ? `?month=${month}` : ""}`, {
      signal: controller.signal,
    }).then(({ data }) => {
      if (controller.signal.aborted) return;
      setReport(data);
      setSlots((current) => current ?? topThree(data.authors));
      setSettled({ key });
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      setSettled({ key, error: error instanceof ApiError ? error.message : "Could not load team performance." });
    });
    return () => controller.abort();
  }, [key, month]);

  const retry = () => setRevision((current) => current + 1);

  async function saveTargets(input: TargetInput) {
    if (!report) return;
    try {
      await clientApiFetch("/api/v1/admin/performance/targets", {
        method: "PUT",
        body: JSON.stringify({ ...input, month: report.month }),
      });
      notify("Targets saved");
      setEditing(undefined);
      retry();
    } catch (error) {
      notify(error instanceof ApiError ? error.message : "Could not save targets", true);
    }
  }

  const failure = !loading && settled?.error;
  if (!report) {
    return failure ? (
      <div role="alert" className="space-y-3 text-sm">
        <p>{failure}</p>
        <button type="button" className="cursor-pointer underline" onClick={retry}>Try again</button>
      </div>
    ) : <p role="status" className="text-sm">Loading team performance…</p>;
  }

  const { authors, traffic } = report;
  const connected = traffic.status === "connected";
  const inProgress = report.month === report.current_month;
  const members = authors.filter((author) => author.system_role !== "reader");
  const withTargets = authors.filter((author) => author.kpi_status !== "none");
  const sum = (pick: (author: AuthorPerformance) => number | null) => authors.reduce((total, author) => total + (pick(author) ?? 0), 0);
  const totalViews = sum((author) => author.views);
  const previous = (author: AuthorPerformance) => author.history[author.history.length - 2];
  const previousMonth = monthLabel(report.months[report.months.length - 2]);
  const countStatus = (...statuses: KpiStatus[]) => authors.filter((author) => statuses.includes(author.kpi_status)).length;
  const pending = countStatus("pending");
  const targetNote = withTargets.length === 0 ? "No targets set"
    : `${countStatus("behind", "missed")} ${inProgress ? "behind pace" : "missed"}${pending ? `, ${pending} without traffic data` : ""}`;
  const tiles = [
    { label: "Articles published", value: formatNumber(sum((author) => author.articles)), note: `${formatNumber(sum((author) => previous(author).articles))} in ${previousMonth}` },
    { label: "Article views", value: connected ? formatNumber(totalViews) : "—", note: connected ? `${formatNumber(sum((author) => previous(author).views))} in ${previousMonth}` : "Needs Google Analytics" },
    {
      label: "Average time per view",
      value: formatDuration(totalViews > 0 ? sum((author) => (author.engagement_seconds_per_view ?? 0) * (author.views ?? 0)) / totalViews : null),
      note: "Time the article was in view",
    },
    {
      label: "Targets achieved",
      value: withTargets.length ? `${countStatus("achieved")} of ${withTargets.length}` : "—",
      note: targetNote,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-black text-black sm:text-3xl">Team Performance</h1>
          <p className="mt-1 font-ui text-sm text-[#666666]">
            Articles, reader traffic, and monthly targets for each team member.
          </p>
        </div>
        <label className="font-ui text-xs font-bold text-black">
          Month
          <select
            value={month || report.current_month}
            onChange={(event) => { setMonth(event.target.value); setEditing(undefined); }}
            className="mt-1.5 block h-10 border border-[#d8d8d8] bg-white px-3 text-sm font-semibold outline-none focus:border-[#504bdc]"
          >
            {recentMonths(report.current_month).map((option) => (
              <option key={option} value={option}>{monthLabel(option)}{option === report.current_month ? " (so far)" : ""}</option>
            ))}
          </select>
        </label>
      </div>

      {failure && (
        <div role="alert" className="border border-red-200 bg-red-50 p-4 font-ui text-sm text-red-700">
          {failure} The figures below are for {monthLabel(report.month)}.{" "}
          <button type="button" onClick={retry} className="cursor-pointer font-bold underline">Try again</button>
        </div>
      )}
      {!connected && (
        <div role="status" className="border border-amber-200 bg-amber-50 p-4 font-ui text-sm text-amber-900">
          {traffic.status === "not_configured" ? (
            <p><strong>Google Analytics is not connected.</strong> Article counts are ready. Set <code>GA_PROPERTY_ID</code> and <code>GA_CREDENTIALS_BASE64</code> on the server to show views.</p>
          ) : (
            <p>{traffic.message} <button type="button" onClick={retry} className="cursor-pointer font-bold underline">Try again</button></p>
          )}
        </div>
      )}
      {connected && (traffic.incomplete || (traffic.time_zone && traffic.time_zone !== report.time_zone)) && (
        <div role="status" className="space-y-1 border border-amber-200 bg-amber-50 p-4 font-ui text-sm text-amber-900">
          {traffic.incomplete && <p>Google limited some rows in this report, so views may be slightly low.</p>}
          {traffic.time_zone && traffic.time_zone !== report.time_zone && (
            <p>Google Analytics counts days in {traffic.time_zone}, while articles are counted in {report.time_zone}. Set ANALYTICS_TIMEZONE to match.</p>
          )}
        </div>
      )}

      <div aria-busy={loading} className={`space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`}>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {tiles.map((tile) => (
            <div key={tile.label} className="border border-[#e5e5e5] bg-white p-5">
              <dt className="font-ui text-xs font-bold text-[#666666]">{tile.label}</dt>
              <dd className="mt-2 font-ui text-3xl font-bold text-black">{tile.value}</dd>
              <dd className="mt-1 font-ui text-xs text-[#666666]">{tile.note}</dd>
            </div>
          ))}
        </dl>

        <section className="border border-[#e5e5e5] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div>
              <h2 className="font-display text-base font-black text-black">KPI progress, {monthLabel(report.month)}</h2>
              <p className="mt-0.5 font-ui text-xs text-[#666666]">
                {inProgress ? `${Math.round(report.elapsed * 100)}% of the month has passed. “Behind” means below that pace.` : "Final result for the month."}
              </p>
            </div>
            {canSetTargets && members.length > 0 && (
              <button type="button" onClick={() => setEditing({})} className="cursor-pointer bg-black px-4 py-2.5 font-ui text-xs font-bold text-white hover:bg-[#504bdc]">
                Set team targets
              </button>
            )}
          </div>
          {canSetTargets && editing && (
            <TargetForm key={editing.author?.id ?? "team"} author={editing.author} members={members} month={report.month} onSave={saveTargets} onClose={() => setEditing(undefined)} />
          )}
          <KpiTable authors={authors} traffic={traffic} onEdit={canSetTargets ? (author) => setEditing({ author }) : undefined} />
        </section>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <ComparisonBars title="Views by team member" description="Google Analytics views this month across all of their articles, old and new." metric="views" authors={authors} />
          <ComparisonBars title="Articles by team member" description="Articles published this month." metric="articles" authors={authors} />
        </div>

        <TrendChart authors={authors} months={report.months} currentMonth={report.current_month} slots={slots ?? [null, null, null]} onSlotsChange={setSlots} trafficAvailable={connected} />
      </div>

      <p className="font-ui text-xs text-[#666666]">
        Months follow {report.time_zone}.
        {connected && traffic.updated_at && ` Traffic updated ${new Date(traffic.updated_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}; Google can take a day or two to finish counting recent views.`}
      </p>
    </div>
  );
}
