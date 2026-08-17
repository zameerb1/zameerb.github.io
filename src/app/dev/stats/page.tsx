"use client";

import { notFound } from "next/navigation";
import {
  StatsClient,
  type DaySlice,
  type HistoryEntry,
} from "@/components/stats/stats-client";

// Deterministic fake history (module scope keeps renders pure).
function makeFakeData(): { days: DaySlice[]; history: HistoryEntry[] } {
  let seed = 42;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };

  const days: DaySlice[] = [];
  const today = new Date();
  for (let i = 118; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const weekday = d.getUTCDay();
    const active = rand() < (weekday === 0 || weekday === 6 ? 0.35 : 0.75);
    days.push({
      date: d.toISOString().slice(0, 10),
      minutes: active ? Math.round(25 + rand() * 130) : 0,
    });
  }

  const tasks = [
    "writing chapter 3",
    "linear algebra problem set",
    "quarterly report",
    "reading — deep work",
    "",
  ];
  const history: HistoryEntry[] = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - Math.floor(i / 2));
    const planned = [25, 50, 90][Math.floor(rand() * 3)]! * 60;
    return {
      startedAt: d.toISOString(),
      plannedSeconds: planned,
      coinsAwarded:
        planned / 60 + (planned >= 3000 ? 10 : 0) + (planned >= 5400 ? 25 : 0),
      taskLabel: tasks[Math.floor(rand() * tasks.length)]!,
    };
  });

  return { days, history };
}

const FAKE = makeFakeData();

/** Dev-only stats harness with generated data. 404s in production. */
export default function StatsDevPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const { days, history } = FAKE;

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <StatsClient
        streakDays={6}
        totalFocusSeconds={87 * 3600}
        coins={432}
        days={days}
        history={history}
      />
    </main>
  );
}
