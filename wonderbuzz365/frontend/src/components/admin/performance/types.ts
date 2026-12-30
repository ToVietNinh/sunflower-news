export type KpiStatus = "none" | "achieved" | "on_track" | "behind" | "missed" | "pending";

export interface MonthResult {
  month: string;
  articles: number;
  /** Null when traffic data is unavailable. */
  views: number | null;
}

export interface AuthorPerformance {
  id: number;
  name: string;
  slug: string;
  avatar_url: string;
  role: string;
  system_role: "admin" | "editor" | "author" | "reader";
  articles: number;
  views: number | null;
  new_article_views: number | null;
  engagement_seconds_per_view: number | null;
  total_published: number;
  drafts: number;
  scheduled: number;
  article_target: number;
  view_target: number;
  kpi_status: KpiStatus;
  history: MonthResult[];
  /** Every article behind `views`, most viewed first. */
  viewed_articles: { id: number; title: string; slug: string; views: number; new: boolean }[];
}

export interface PerformanceReport {
  month: string;
  current_month: string;
  months: string[];
  elapsed: number;
  time_zone: string;
  traffic: {
    status: "connected" | "not_configured" | "error";
    message?: string;
    updated_at?: string;
    incomplete: boolean;
    time_zone?: string;
    property_id?: string;
    hosts?: string[];
    start_date?: string;
    end_date?: string;
  };
  authors: AuthorPerformance[];
}

export type Metric = "views" | "articles";

export function monthLabel(month: string, style: "short" | "long" = "long") {
  const [year, number] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: style, year: style === "long" ? "numeric" : undefined, timeZone: "UTC",
  }).format(new Date(Date.UTC(year, number - 1)));
}

export function formatNumber(value: number | null) {
  return value === null ? "—" : value.toLocaleString("en-US");
}

export function formatDuration(seconds: number | null) {
  if (seconds === null) return "—";
  const total = Math.round(seconds);
  return total < 60 ? `${total}s` : `${Math.floor(total / 60)}m ${String(total % 60).padStart(2, "0")}s`;
}
