"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { formatDuration } from "@/lib/time";

export type DaySlice = {
  /** ISO date (UTC). */
  date: string;
  minutes: number;
};

export type HistoryEntry = {
  startedAt: string;
  plannedSeconds: number;
  coinsAwarded: number;
  taskLabel: string;
};

type StatsClientProps = {
  streakDays: number;
  totalFocusSeconds: number;
  coins: number;
  /** Daily minutes, oldest → newest, covering the heatmap window. */
  days: DaySlice[];
  history: HistoryEntry[];
};

// Sequential moss ramp (magnitude): lightness runs 0.86 → 0.47, monotonic.
// Cells/bars carry tooltips and a table view backs everything, per the
// low-contrast relief rule.
const RAMP = ["#cdd5ae", "#a4bb85", "#79975f", "#4c6339"];
const EMPTY_CELL = "#efe5d2";
const BAR_COLOR = "#6f8a58";

function rampColor(minutes: number): string {
  if (minutes <= 0) return EMPTY_CELL;
  if (minutes < 30) return RAMP[0]!;
  if (minutes < 60) return RAMP[1]!;
  if (minutes < 120) return RAMP[2]!;
  return RAMP[3]!;
}

const WEEKDAY_LABELS = ["Mon", "", "Wed", "", "Fri", "", ""];

export function StatsClient({
  streakDays,
  totalFocusSeconds,
  coins,
  days,
  history,
}: StatsClientProps) {
  const last14 = days.slice(-14);
  const thisWeekMinutes = days.slice(-7).reduce((sum, d) => sum + d.minutes, 0);

  return (
    <div>
      <h1 className="font-display text-3xl font-bold">Your focus</h1>
      <p className="mt-1.5 text-cocoa">Every quiet minute, written down.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        <StatTile
          label="Streak"
          value={`${streakDays}`}
          unit={streakDays === 1 ? "day" : "days"}
        />
        <StatTile
          label="This week"
          value={formatDuration(thisWeekMinutes * 60)}
        />
        <StatTile label="All time" value={formatDuration(totalFocusSeconds)} />
        <StatTile label="Coins" value={`${coins}`} />
      </div>

      <Card className="mt-6">
        <h2 className="font-display text-lg font-bold">Last 14 days</h2>
        <BarChart days={last14} />
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg font-bold">The long haul</h2>
        <Heatmap days={days} />
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-lg font-bold">Recent sessions</h2>
        {history.length === 0 ? (
          <p className="mt-3 text-cocoa">
            Nothing here yet — your first finished session starts the record.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs font-semibold tracking-wide text-cocoa-mild uppercase">
                  <th className="py-2 pr-4 font-semibold">When</th>
                  <th className="py-2 pr-4 font-semibold">Length</th>
                  <th className="py-2 pr-4 font-semibold">Working on</th>
                  <th className="py-2 text-right font-semibold">Coins</th>
                </tr>
              </thead>
              <tbody>
                {history.map((entry, i) => (
                  <tr key={i} className="border-t border-sand/50">
                    <td className="py-2.5 pr-4 whitespace-nowrap text-cocoa">
                      {new Date(entry.startedAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}{" "}
                      {new Date(entry.startedAt).toLocaleTimeString(undefined, {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="py-2.5 pr-4 tabular-nums">
                      {formatDuration(entry.plannedSeconds)}
                    </td>
                    <td className="max-w-56 truncate py-2.5 pr-4 text-cocoa">
                      {entry.taskLabel || "—"}
                    </td>
                    <td className="py-2.5 text-right font-semibold text-honey-deep tabular-nums">
                      +{entry.coinsAwarded}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function StatTile({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit?: string;
}) {
  return (
    <Card className="py-5">
      <p className="text-xs font-semibold tracking-wide text-cocoa-mild uppercase">
        {label}
      </p>
      <p className="mt-1 font-display text-3xl font-bold tabular-nums">
        {value}
        {unit ? (
          <span className="ml-1.5 text-base font-semibold text-cocoa">
            {unit}
          </span>
        ) : null}
      </p>
    </Card>
  );
}

function BarChart({ days }: { days: DaySlice[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(60, ...days.map((d) => d.minutes));
  const maxIndex = days.reduce(
    (best, d, i) => (d.minutes > (days[best]?.minutes ?? 0) ? i : best),
    0,
  );

  const width = 560;
  const height = 150;
  const plotH = 110;
  const barW = 26;
  const gap = (width - days.length * barW) / (days.length + 1);

  return (
    <div className="relative mt-3 overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="min-w-[480px]"
        role="img"
        aria-label="Focus minutes per day, last 14 days"
      >
        {/* recessive gridlines */}
        {[0.5, 1].map((f) => (
          <line
            key={f}
            x1={0}
            x2={width}
            y1={12 + plotH - plotH * f}
            y2={12 + plotH - plotH * f}
            stroke="#e7d7bd"
            strokeWidth="1"
          />
        ))}
        {days.map((day, i) => {
          const h = Math.max(2, (day.minutes / max) * plotH);
          const x = gap + i * (barW + gap);
          const y = 12 + plotH - h;
          const weekday = new Date(`${day.date}T00:00:00Z`).toLocaleDateString(
            undefined,
            { weekday: "narrow", timeZone: "UTC" },
          );
          return (
            <g key={day.date}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx={4}
                fill={day.minutes > 0 ? BAR_COLOR : EMPTY_CELL}
                opacity={hover === null || hover === i ? 1 : 0.55}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              />
              {/* selective direct label: the best day only */}
              {i === maxIndex && day.minutes > 0 ? (
                <text
                  x={x + barW / 2}
                  y={y - 5}
                  textAnchor="middle"
                  className="fill-espresso text-[11px] font-semibold"
                >
                  {day.minutes}m
                </text>
              ) : null}
              <text
                x={x + barW / 2}
                y={height - 8}
                textAnchor="middle"
                className="fill-(--color-cocoa-mild) text-[10px]"
              >
                {weekday}
              </text>
            </g>
          );
        })}
      </svg>
      {hover !== null && days[hover] ? (
        <div className="pointer-events-none absolute -top-1 left-1/2 -translate-x-1/2 rounded-full bg-espresso px-3 py-1 text-xs font-semibold text-linen">
          {new Date(`${days[hover]!.date}T00:00:00Z`).toLocaleDateString(
            undefined,
            {
              weekday: "short",
              month: "short",
              day: "numeric",
              timeZone: "UTC",
            },
          )}
          {" · "}
          {days[hover]!.minutes} min
        </div>
      ) : null}
    </div>
  );
}

function Heatmap({ days }: { days: DaySlice[] }) {
  const [hover, setHover] = useState<DaySlice | null>(null);

  // Align columns to weeks (Monday-first).
  const first = days[0];
  if (!first) return null;
  const firstDow = (new Date(`${first.date}T00:00:00Z`).getUTCDay() + 6) % 7;
  const cells: (DaySlice | null)[] = [
    ...Array.from({ length: firstDow }, () => null),
    ...days,
  ];
  const weeks: (DaySlice | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }

  const cell = 13;
  const cellGap = 3;

  return (
    <div className="mt-3">
      <div className="flex items-start gap-2 overflow-x-auto pb-1">
        <div
          className="grid shrink-0 text-[9px] text-cocoa-mild"
          style={{ gridTemplateRows: `repeat(7, ${cell}px)`, rowGap: cellGap }}
        >
          {WEEKDAY_LABELS.map((label, i) => (
            <span key={i} className="leading-[13px]">
              {label}
            </span>
          ))}
        </div>
        {weeks.map((week, wi) => (
          <div
            key={wi}
            className="grid shrink-0"
            style={{
              gridTemplateRows: `repeat(7, ${cell}px)`,
              rowGap: cellGap,
            }}
          >
            {Array.from({ length: 7 }, (_, di) => {
              const day = week[di] ?? null;
              return (
                <span
                  key={di}
                  className="rounded-[3px]"
                  style={{
                    width: cell,
                    height: cell,
                    background: day ? rampColor(day.minutes) : "transparent",
                  }}
                  onMouseEnter={() => day && setHover(day)}
                  onMouseLeave={() => setHover(null)}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-cocoa-mild">
        <span className="h-5">
          {hover
            ? `${new Date(`${hover.date}T00:00:00Z`).toLocaleDateString(
                undefined,
                { month: "short", day: "numeric", timeZone: "UTC" },
              )} · ${hover.minutes} min`
            : ""}
        </span>
        <span className="flex items-center gap-1">
          less
          <span
            className="rounded-[3px]"
            style={{ width: 11, height: 11, background: EMPTY_CELL }}
          />
          {RAMP.map((color) => (
            <span
              key={color}
              className="rounded-[3px]"
              style={{ width: 11, height: 11, background: color }}
            />
          ))}
          more
        </span>
      </div>
    </div>
  );
}
