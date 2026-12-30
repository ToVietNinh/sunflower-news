import type { AuthorPerformance, Metric } from "./types";
import { formatNumber } from "./types";

const MAX_ROWS = 10;

export function ComparisonBars({ title, description, metric, authors }: {
  title: string;
  description: string;
  metric: Metric;
  authors: AuthorPerformance[];
}) {
  const rows = authors
    .map((author) => ({
      author,
      value: author[metric],
      target: metric === "views" ? author.view_target : author.article_target,
    }))
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0) || a.author.name.localeCompare(b.author.name));
  const shown = rows.slice(0, MAX_ROWS);
  const max = Math.max(1, ...shown.flatMap((row) => [row.value ?? 0, row.target]));
  const hasTargets = shown.some((row) => row.target > 0);
  const unavailable = rows.every((row) => row.value === null);

  return (
    <section className="border border-[#e5e5e5] bg-white p-5">
      <h2 className="font-display text-base font-black text-black">{title}</h2>
      <p className="mt-0.5 font-ui text-xs text-[#666666]">{description}</p>
      {hasTargets && !unavailable && (
        <p className="mt-3 flex items-center gap-2 font-ui text-xs text-[#666666]">
          <span aria-hidden="true" className="h-3.5 w-0.5 bg-[#191919]" /> Monthly target
        </p>
      )}
      {unavailable ? (
        <p className="py-12 text-center font-ui text-sm text-[#666666]">
          {rows.length === 0 ? "No team members to compare." : "Traffic data is not available."}
        </p>
      ) : (
        <ul className="mt-4 space-y-1">
          {shown.map(({ author, value, target }) => (
            <li
              key={author.id}
              tabIndex={0}
              aria-label={`${author.name}: ${formatNumber(value)} ${metric}${target > 0 ? `, target ${formatNumber(target)}` : ""}`}
              className="group relative grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)_4.5rem] items-center gap-3 py-1 outline-offset-2 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)_4.5rem]"
            >
              <span className="truncate font-ui text-xs font-semibold text-black">{author.name}</span>
              <span className="relative block h-5 border-l border-[#c2c2c2]">
                <span
                  className="absolute inset-y-0.5 left-0 rounded-r bg-[#504bdc] group-hover:bg-[#6b67e6]"
                  style={{ width: `${((value ?? 0) * 100) / max}%` }}
                />
                {target > 0 && (
                  <span
                    className="absolute -inset-y-0.5 w-0.5 -translate-x-full bg-[#191919] ring-1 ring-white"
                    style={{ left: `${(target * 100) / max}%` }}
                  />
                )}
              </span>
              <span className="text-right font-ui text-xs font-bold tabular-nums text-black">{formatNumber(value)}</span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-full left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap bg-black px-3 py-2 font-ui text-xs text-white shadow-lg group-hover:block group-focus-visible:block"
              >
                <strong>{formatNumber(value)}</strong> {metric} · {author.name}
                {target > 0 && <> · {Math.round(((value ?? 0) * 100) / target)}% of {formatNumber(target)}</>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {rows.length > MAX_ROWS && !unavailable && (
        <p className="mt-3 font-ui text-xs text-[#666666]">Showing the top {MAX_ROWS}. The table below lists everyone.</p>
      )}
    </section>
  );
}
