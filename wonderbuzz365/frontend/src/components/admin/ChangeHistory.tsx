"use client";

import { useEffect, useState } from "react";
import { ApiError, clientApiFetch } from "@/lib/http";

interface AuditEntry {
  id: number;
  created_at: string;
  actor_name: string;
  action: string;
  subject_name: string;
  old_value: string;
  new_value: string;
}

interface AuditPage {
  entries: AuditEntry[];
  has_more: boolean;
}

const dateTime = (value: string) =>
  new Date(value).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });

function describe({ action, subject_name: subject, old_value: before, new_value: after }: AuditEntry) {
  const name = <strong className="text-black">{subject}</strong>;
  switch (action) {
    case "role_changed": return <>changed the role of {name} from {before} to {after}</>;
    case "status_changed": return <>changed the account status of {name} from {before} to {after}</>;
    case "name_changed": return <>renamed {name} to {after}</>;
    case "profile_changed": return <>changed the {after} of {name}</>;
    case "member_added": return <>added {name} as {after}</>;
    case "member_removed": return <>removed {name}, who was {before}</>;
    case "author_changed": return <>changed the author of {name} from {before} to {after}</>;
    case "article_deleted": return <>deleted the published article {name} by {before}</>;
    case "article_unpublished": return <>unpublished {name} (now {after})</>;
    case "publish_date_changed": return <>moved the publish date of {name} from {dateTime(before)} to {dateTime(after)}</>;
    case "targets_changed": return <>changed the monthly targets of {name} from {before} to {after}</>;
    default: return <>{action}: {name} {before} {after}</>;
  }
}

/** Newest changes first. A new `version` reloads the list after a change on this page. */
export function ChangeHistory({ version }: { version: string }) {
  const [page, setPage] = useState<AuditPage>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void clientApiFetch<AuditPage>("/api/v1/admin/audit-log", { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setPage(data);
        setError("");
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setError(reason instanceof ApiError ? reason.message : "Could not load the change history.");
      });
    return () => controller.abort();
  }, [version, attempt]);

  async function loadMore() {
    const last = page?.entries.at(-1);
    if (!last || loadingMore) return;
    setLoadingMore(true);
    try {
      const { data } = await clientApiFetch<AuditPage>(`/api/v1/admin/audit-log?before=${last.id}`);
      // Skip the result if the list was reloaded while this page was on its way.
      setPage((current) => current?.entries.at(-1)?.id === last.id
        ? { entries: [...current.entries, ...data.entries], has_more: data.has_more }
        : current);
      setError("");
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : "Could not load older changes.");
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <section className="border border-[#e5e5e5] bg-white">
      <div className="px-5 py-4">
        <h2 className="font-display text-base font-black text-black">Change history</h2>
        <p className="mt-0.5 font-ui text-xs text-[#666666]">
          Roles, accounts, profiles, monthly targets, and changes to the author, date, or status of published articles. Entries cannot be edited or removed here.
        </p>
      </div>
      {error && (
        <p role="alert" className="border-t border-[#eaeaea] px-5 py-3 font-ui text-xs text-red-700">
          {error}{" "}
          <button type="button" onClick={() => setAttempt((current) => current + 1)} className="cursor-pointer font-bold underline">Try again</button>
        </p>
      )}
      {!page && !error && <p role="status" className="border-t border-[#eaeaea] px-5 py-4 font-ui text-xs">Loading change history…</p>}
      {page?.entries.length === 0 && (
        <p className="border-t border-[#eaeaea] px-5 py-4 font-ui text-xs text-[#666666]">No changes recorded yet.</p>
      )}
      {page && page.entries.length > 0 && (
        <ol className="divide-y divide-[#eaeaea] border-t border-[#eaeaea]">
          {page.entries.map((entry) => (
            <li key={entry.id} className="flex flex-col gap-1 px-5 py-3 font-ui text-xs text-[#555555] sm:flex-row sm:justify-between sm:gap-6">
              <span className="min-w-0 break-words"><strong className="text-black">{entry.actor_name}</strong> {describe(entry)}</span>
              <time dateTime={entry.created_at} className="shrink-0 tabular-nums text-[#666666]">{dateTime(entry.created_at)}</time>
            </li>
          ))}
        </ol>
      )}
      {page?.has_more && (
        <div className="border-t border-[#eaeaea] px-5 py-3">
          <button type="button" disabled={loadingMore} onClick={() => void loadMore()} className="cursor-pointer font-ui text-xs font-bold underline underline-offset-4 hover:text-[#504bdc] disabled:opacity-60">
            {loadingMore ? "Loading…" : "Show older changes"}
          </button>
        </div>
      )}
    </section>
  );
}
