import { redirect } from "next/navigation";
import {
  StatsClient,
  type DaySlice,
  type HistoryEntry,
} from "@/components/stats/stats-client";
import { getCurrentProfile } from "@/lib/data/profile";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Stats" };

const WINDOW_DAYS = 119; // 17 weeks

export default async function StatsPage() {
  const supabase = await createClient();
  const profile = await getCurrentProfile();
  if (!supabase || !profile) redirect("/login");

  const since = new Date();
  since.setUTCDate(since.getUTCDate() - WINDOW_DAYS + 1);
  since.setUTCHours(0, 0, 0, 0);

  const { data: sessions } = await supabase
    .from("sessions")
    .select("started_at,planned_seconds,coins_awarded,task_label,completed")
    .eq("completed", true)
    .gte("started_at", since.toISOString())
    .order("started_at", { ascending: false });

  const minutesByDate = new Map<string, number>();
  for (const session of sessions ?? []) {
    const date = session.started_at.slice(0, 10);
    minutesByDate.set(
      date,
      (minutesByDate.get(date) ?? 0) + Math.round(session.planned_seconds / 60),
    );
  }

  const days: DaySlice[] = [];
  for (let i = 0; i < WINDOW_DAYS; i++) {
    const d = new Date(since);
    d.setUTCDate(since.getUTCDate() + i);
    const date = d.toISOString().slice(0, 10);
    days.push({ date, minutes: minutesByDate.get(date) ?? 0 });
  }

  const history: HistoryEntry[] = (sessions ?? []).slice(0, 20).map((s) => ({
    startedAt: s.started_at,
    plannedSeconds: s.planned_seconds,
    coinsAwarded: s.coins_awarded,
    taskLabel: s.task_label,
  }));

  return (
    <StatsClient
      streakDays={profile.streak_days}
      totalFocusSeconds={profile.total_focus_seconds}
      coins={profile.coins}
      days={days}
      history={history}
    />
  );
}
