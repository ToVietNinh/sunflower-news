"use client";

import { useEffect, useRef, useState } from "react";
import type { AuthorPerformance, Metric } from "./types";
import { formatNumber, monthLabel } from "./types";

// Fixed slots: a person keeps their colour while others are added or removed.
export const COMPARE_COLORS = ["#504bdc", "#f47230", "#00b894"];
export type CompareSlots = (number | null)[];

const HEIGHT = 260;
const MARGIN = { top: 12, right: 20, bottom: 28, left: 52 };

function niceMax(value: number) {
  if (value <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(value / 4));
  const multiple = [1, 2, 2.5, 5, 10].find((m) => m * step * 4 >= value && Number.isInteger(m * step)) ?? 10;
  return multiple * step * 4;
}

function axisNumber(value: number, max: number) {
  return max < 10_000
    ? value.toLocaleString("en-US")
    : new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

export function TrendChart({ authors, months, currentMonth, slots, onSlotsChange, trafficAvailable }: {
  authors: AuthorPerformance[];
  months: string[];
  currentMonth: string;
  slots: CompareSlots;
  onSlotsChange: (slots: CompareSlots) => void;
  trafficAvailable: boolean;
}) {
  const [chosenMetric, setMetric] = useState<Metric>("views");
  const metric = trafficAvailable ? chosenMetric : "articles";
  const [active, setActive] = useState<number | null>(null);
  const [width, setWidth] = useState(640);
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!frame.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)));
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);

  const series = slots.flatMap((id, slot) => {
    const author = authors.find((item) => item.id === id);
    return author ? [{ author, color: COMPARE_COLORS[slot], values: author.history.map((point) => point[metric] ?? 0) }] : [];
  });
  const max = niceMax(Math.max(0, ...series.flatMap((line) => line.values)));
  const plotWidth = width - MARGIN.left - MARGIN.right;
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const x = (index: number) => MARGIN.left + (plotWidth * index) / Math.max(1, months.length - 1);
  const y = (value: number) => MARGIN.top + plotHeight * (1 - value / max);
  const full = slots.every((id) => id !== null && authors.some((author) => author.id === id));

  function toggle(id: number) {
    if (slots.includes(id)) {
      onSlotsChange(slots.map((slot) => (slot === id ? null : slot)));
      return;
    }
    const free = slots.findIndex((slot) => slot === null || !authors.some((author) => author.id === slot));
    if (free >= 0) onSlotsChange(slots.map((slot, index) => (index === free ? id : slot)));
  }

  function moveTo(clientX: number) {
    const box = frame.current?.getBoundingClientRect();
    if (!box) return;
    const ratio = (clientX - box.left - MARGIN.left) / plotWidth;
    setActive(Math.max(0, Math.min(months.length - 1, Math.round(ratio * (months.length - 1)))));
  }

  return (
    <section className="border border-[#e5e5e5] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-black text-black">Six-month comparison</h2>
          <p className="mt-0.5 font-ui text-xs text-[#666666]">
            {metric === "views" ? "Google Analytics views across each person’s articles" : "Articles published"} per month. Compare up to three people.
          </p>
        </div>
        <div role="group" aria-label="Measure" className="flex border border-[#d8d8d8]">
          {(["views", "articles"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={metric === option}
              disabled={option === "views" && !trafficAvailable}
              onClick={() => setMetric(option)}
              className={`cursor-pointer px-3 py-1.5 font-ui text-xs font-bold capitalize disabled:cursor-not-allowed disabled:opacity-50 ${metric === option ? "bg-black text-white" : "text-[#555555]"}`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div role="group" aria-label="People to compare" className="mt-4 flex flex-wrap gap-2">
        {authors.map((author) => {
          const slot = slots.indexOf(author.id);
          return (
            <button
              key={author.id}
              type="button"
              aria-pressed={slot >= 0}
              disabled={slot < 0 && full}
              title={slot < 0 && full ? "Remove someone first to compare this person" : undefined}
              onClick={() => toggle(author.id)}
              className={`inline-flex cursor-pointer items-center gap-2 border px-2.5 py-1 font-ui text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${slot >= 0 ? "border-black text-black" : "border-[#dddddd] text-[#666666] hover:border-black"}`}
            >
              <span aria-hidden="true" className="h-0.5 w-4" style={{ background: slot >= 0 ? COMPARE_COLORS[slot] : "#c2c2c2" }} />
              {author.name}
            </button>
          );
        })}
      </div>

      <div
        ref={frame}
        className="relative mt-4"
        onPointerMove={(event) => moveTo(event.clientX)}
        onPointerLeave={() => setActive(null)}
      >
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          tabIndex={0}
          aria-label={`Line chart of monthly ${metric} for ${series.map((line) => line.author.name).join(", ") || "no one"}. Use the arrow keys to read each month, or open the table below.`}
          onFocus={() => setActive((current) => current ?? months.length - 1)}
          onBlur={() => setActive(null)}
          onKeyDown={(event) => {
            const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
            if (!step) return;
            event.preventDefault();
            setActive((current) => Math.max(0, Math.min(months.length - 1, (current ?? months.length - 1) + step)));
          }}
          className="block max-w-full"
        >
          {[0, 1, 2, 3, 4].map((tick) => {
            const value = (max * tick) / 4;
            return (
              <g key={tick}>
                <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(value)} y2={y(value)} stroke={tick === 0 ? "#c2c2c2" : "#e7e7e7"} />
                <text x={MARGIN.left - 8} y={y(value)} dy="0.32em" textAnchor="end" className="fill-[#666666] font-ui text-[11px] tabular-nums">
                  {axisNumber(value, max)}
                </text>
              </g>
            );
          })}
          {months.map((month, index) => (
            <text key={month} x={x(index)} y={HEIGHT - 8} textAnchor="middle" className="fill-[#666666] font-ui text-[11px]">
              {monthLabel(month, "short")}
            </text>
          ))}
          {active !== null && series.length > 0 && (
            <line x1={x(active)} x2={x(active)} y1={MARGIN.top} y2={MARGIN.top + plotHeight} stroke="#666666" />
          )}
          {series.map(({ author, color, values }) => (
            <g key={author.id}>
              <polyline
                points={values.map((value, index) => `${x(index)},${y(value)}`).join(" ")}
                fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round"
              />
              {values.map((value, index) => (index === values.length - 1 || index === active) && (
                <circle key={index} cx={x(index)} cy={y(value)} r={4.5} fill={color} stroke="#ffffff" strokeWidth={2} />
              ))}
            </g>
          ))}
        </svg>
        {series.length === 0 && (
          <p className="absolute inset-0 grid place-items-center font-ui text-sm text-[#666666]">Choose someone to compare.</p>
        )}
        {active !== null && series.length > 0 && (
          <div
            role="status"
            className="pointer-events-none absolute top-2 z-10 bg-black px-3 py-2 font-ui text-xs text-white shadow-lg"
            style={active > (months.length - 1) / 2 ? { right: width - x(active) + 12 } : { left: x(active) + 12 }}
          >
            <p className="mb-1 whitespace-nowrap text-white/70">
              {monthLabel(months[active])}{months[active] === currentMonth && " (so far)"}
            </p>
            {series.map(({ author, color, values }) => (
              <p key={author.id} className="flex items-center gap-2 whitespace-nowrap">
                <span aria-hidden="true" className="h-0.5 w-3" style={{ background: color }} />
                <strong>{formatNumber(values[active])}</strong> <span className="text-white/80">{author.name}</span>
              </p>
            ))}
          </div>
        )}
      </div>

      <details className="mt-3 font-ui text-xs">
        <summary className="cursor-pointer font-semibold text-[#504bdc]">Show everyone as a table</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-right tabular-nums">
            <thead>
              <tr className="border-b border-[#e5e5e5] text-[#666666]">
                <th scope="col" className="py-2 pr-4 text-left font-semibold">Monthly {metric}</th>
                {months.map((month) => (
                  <th key={month} scope="col" className="whitespace-nowrap py-2 pl-4 font-semibold">
                    {monthLabel(month, "short")}{month === currentMonth && "*"}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {authors.map((author) => (
                <tr key={author.id} className="border-b border-[#f0f0f0]">
                  <th scope="row" className="whitespace-nowrap py-2 pr-4 text-left font-semibold text-black">{author.name}</th>
                  {author.history.map((point) => <td key={point.month} className="py-2 pl-4">{formatNumber(point[metric])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          {months.includes(currentMonth) && <p className="mt-2 text-[#666666]">* Month in progress.</p>}
        </div>
      </details>
    </section>
  );
}
