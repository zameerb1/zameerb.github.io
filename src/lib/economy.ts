/**
 * Client-side mirror of the economy rules in
 * supabase/migrations/20260817000002_sessions.sql — the database is the
 * authority; this exists for optimistic UI and tests. Change both together.
 */

export const MIN_SESSION_SECONDS = 60;
export const MAX_SESSION_SECONDS = 4 * 60 * 60;

/** Completing earlier than planned end minus this is rejected. */
export const EARLY_GRACE_SECONDS = 5;
/** Completing later than planned end plus this settles as abandoned. */
export const LATE_GRACE_SECONDS = 15 * 60;

export const DURATION_PRESETS_MINUTES = [25, 50, 90] as const;

/** 1 coin per planned minute, +10 at ≥50 min, +25 more at ≥90 min. */
export function coinsForSession(plannedSeconds: number): number {
  const minutes = Math.floor(plannedSeconds / 60);
  let coins = minutes;
  if (minutes >= 50) coins += 10;
  if (minutes >= 90) coins += 25;
  return coins;
}

/**
 * Streak transition on completing a session "today" (UTC dates, matching
 * the SQL): same day keeps the streak, consecutive days grow it, a gap
 * resets to 1.
 */
export function nextStreak(
  currentStreak: number,
  lastSessionDate: string | null,
  todayUtc: string,
): number {
  if (lastSessionDate === todayUtc) return currentStreak;
  if (lastSessionDate === previousUtcDay(todayUtc)) return currentStreak + 1;
  return 1;
}

function previousUtcDay(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
