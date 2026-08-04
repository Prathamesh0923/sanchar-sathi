"use client";

import { useState } from "react";

/**
 * Horizontal bar list — the form used for "Requests by module", "Grievance
 * status" and "Popular intents". Rendered as a real <table> so the chart *is*
 * its own table view: every row carries a text label and a value, so identity
 * never depends on colour alone.
 */
export type BarDatum = { label: string; value: number; color?: string; hint?: string };

export function BarList({
  data,
  unit = "",
  empty = "No data yet.",
}: {
  data: BarDatum[];
  unit?: string;
  empty?: string;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));

  if (!data.length || data.every((d) => d.value === 0)) {
    return (
      <div className="px-4 py-10 text-center">
        <p className="text-sm text-muted">{empty}</p>
        <p className="text-xs text-muted/80 mt-1">
          An empty chart is normal at first — it fills in as citizens use the bot.
        </p>
      </div>
    );
  }

  return (
    <table className="w-full text-[13px]">
      <caption className="sr-only">Values by category</caption>
      <tbody>
        {data.map((d) => {
          const pct = (d.value / max) * 100;
          const active = hover === d.label;
          return (
            <tr
              key={d.label}
              onMouseEnter={() => setHover(d.label)}
              onMouseLeave={() => setHover(null)}
              className="align-middle"
            >
              <th
                scope="row"
                className="py-1.5 pr-3 font-normal text-left text-ink whitespace-nowrap max-w-[13rem] truncate"
                title={d.hint ?? d.label}
              >
                {d.label}
              </th>
              <td className="py-1.5 w-full">
                <div className="h-2.5 rounded-[4px] bg-line/60 overflow-hidden">
                  <div
                    className="h-full rounded-[4px] transition-[width,opacity] duration-300"
                    style={{
                      width: `${Math.max(pct, 2)}%`,
                      background: d.color ?? "var(--color-teal-600)",
                      opacity: hover && !active ? 0.55 : 1,
                    }}
                  />
                </div>
              </td>
              <td className="py-1.5 pl-3 text-right tabular-nums font-semibold text-navy-900 whitespace-nowrap">
                {d.value.toLocaleString("en-IN")}
                {unit}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Status colours (fixed roles, always paired with their text label). */
export const STATUS_COLOR: Record<string, string> = {
  OPEN: "#fab219",
  IN_PROGRESS: "#0e7c86",
  ESCALATED: "#d03b3b",
  RESOLVED: "#0ca30c",
  CLOSED: "#8a97a6",
};

/** Sparkline for messages over the last 14 days. */
export function Sparkline({ points }: { points: { day: string; value: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (points.length < 2) {
    return <p className="text-sm text-muted px-4 py-8 text-center">Not enough history yet.</p>;
  }
  const max = Math.max(1, ...points.map((p) => p.value));
  const w = 100;
  const h = 32;
  const step = w / (points.length - 1);
  const path = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${(i * step).toFixed(2)},${(h - (p.value / max) * h).toFixed(2)}`)
    .join(" ");

  return (
    <div className="px-4 py-3">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        preserveAspectRatio="none"
        className="w-full h-16"
        role="img"
        aria-label={`Messages per day over the last ${points.length} days`}
      >
        <path d={path} fill="none" stroke="var(--color-teal-600)" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
        {points.map((p, i) => (
          <circle
            key={p.day}
            cx={i * step}
            cy={h - (p.value / max) * h}
            r={hover === i ? 1.6 : 0.9}
            fill="var(--color-teal-700)"
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          />
        ))}
      </svg>
      <p className="text-xs text-muted mt-1 h-4">
        {hover != null ? `${points[hover].day} — ${points[hover].value} messages` : " "}
      </p>
    </div>
  );
}
