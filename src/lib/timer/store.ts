"use client";

import { create } from "zustand";
import { createClient } from "@/lib/supabase/client";
import type { SessionRow } from "@/lib/database.types";

export type TimerPhase =
  | "loading" // hydrating from the server
  | "idle"
  | "running"
  | "completing" // completion RPC in flight
  | "celebrated" // paid out, showing the reward
  | "expired" // came back too late; session settled with no coins
  | "break"; // client-side break countdown (no coins involved)

export type ActiveSession = {
  id: string;
  startedAtMs: number; // server clock
  plannedSeconds: number;
  taskLabel: string;
};

type TimerStore = {
  phase: TimerPhase;
  session: ActiveSession | null;
  /** serverNow - clientNow, refreshed on every hydrate. */
  serverOffsetMs: number;
  lastReward: { coins: number; focusSeconds: number } | null;
  breakEndsAtMs: number | null;
  error: string | null;
  /** Earliest client time we'll (re)attempt auto-completion. */
  completeRetryAtMs: number;

  serverNowMs: () => number;
  remainingSeconds: () => number;
  breakRemainingSeconds: () => number;

  hydrate: () => Promise<void>;
  start: (plannedSeconds: number, taskLabel: string) => Promise<void>;
  complete: () => Promise<void>;
  abandon: () => Promise<void>;
  startBreak: (minutes: number) => void;
  dismiss: () => void;
  /** Called ~4×/s by the UI; drives auto-completion and break end. */
  tick: () => void;
};

function toActive(row: SessionRow): ActiveSession {
  return {
    id: row.id,
    startedAtMs: Date.parse(row.started_at),
    plannedSeconds: row.planned_seconds,
    taskLabel: row.task_label,
  };
}

export const useTimerStore = create<TimerStore>((set, get) => ({
  phase: "loading",
  session: null,
  serverOffsetMs: 0,
  lastReward: null,
  breakEndsAtMs: null,
  error: null,
  completeRetryAtMs: 0,

  serverNowMs: () => Date.now() + get().serverOffsetMs,

  remainingSeconds: () => {
    const { session } = get();
    if (!session) return 0;
    const endMs = session.startedAtMs + session.plannedSeconds * 1000;
    return (endMs - get().serverNowMs()) / 1000;
  },

  breakRemainingSeconds: () => {
    const { breakEndsAtMs } = get();
    if (breakEndsAtMs === null) return 0;
    return (breakEndsAtMs - Date.now()) / 1000;
  },

  hydrate: async () => {
    const supabase = createClient();
    if (!supabase) {
      set({ phase: "idle" });
      return;
    }
    const { data, error } = await supabase.rpc("get_active_session");
    if (error) {
      // Offline or transient — keep whatever state we have; a later
      // visibility/online event will retry.
      if (get().phase === "loading") set({ phase: "idle" });
      return;
    }
    const payload = data as {
      server_now: string;
      session: SessionRow | null;
    };
    const serverOffsetMs = Date.parse(payload.server_now) - Date.now();

    if (payload.session) {
      set({
        serverOffsetMs,
        session: toActive(payload.session),
        phase: "running",
        error: null,
      });
      return;
    }

    // No live session on the server. Don't clobber terminal UI states the
    // user is still looking at (reward, expiry notice, a break).
    const { phase } = get();
    if (phase === "loading" || phase === "running" || phase === "completing") {
      set({ serverOffsetMs, session: null, phase: "idle" });
    } else {
      set({ serverOffsetMs });
    }
  },

  start: async (plannedSeconds, taskLabel) => {
    const supabase = createClient();
    if (!supabase) return;
    set({ error: null });
    const { data, error } = await supabase.rpc("start_session", {
      p_planned_seconds: Math.round(plannedSeconds),
      p_task_label: taskLabel,
    });
    if (error || !data) {
      set({
        error:
          error?.message === "planned_seconds_out_of_range"
            ? "Sessions run from 1 minute to 4 hours."
            : "Couldn't start the session. Check your connection and try again.",
      });
      return;
    }
    set({
      session: toActive(data),
      phase: "running",
      lastReward: null,
      breakEndsAtMs: null,
    });
  },

  complete: async () => {
    const { session, phase } = get();
    if (!session || (phase !== "running" && phase !== "completing")) return;
    if (phase === "running") set({ phase: "completing" });

    const supabase = createClient();
    if (!supabase) return;
    const { data, error } = await supabase.rpc("complete_session", {
      p_session_id: session.id,
    });

    if (error || !data) {
      if (error?.message === "too_early") {
        // Our clock ran hot vs the server; resync and retry shortly.
        set({ phase: "running", completeRetryAtMs: Date.now() + 3000 });
        void get().hydrate();
      } else {
        // Likely offline at the moment of completion. Keep trying — the
        // server allows settling up to 15 minutes past the planned end.
        set({ phase: "running", completeRetryAtMs: Date.now() + 5000 });
      }
      return;
    }

    if (data.completed) {
      set({
        phase: "celebrated",
        session: null,
        lastReward: {
          coins: data.coins_awarded,
          focusSeconds: data.planned_seconds,
        },
      });
    } else {
      set({ phase: "expired", session: null, lastReward: null });
    }
  },

  abandon: async () => {
    const { session } = get();
    if (!session) return;
    const supabase = createClient();
    if (!supabase) return;
    set({ phase: "idle", session: null });
    await supabase.rpc("abandon_session", { p_session_id: session.id });
  },

  startBreak: (minutes) => {
    set({
      phase: "break",
      breakEndsAtMs: Date.now() + minutes * 60_000,
      lastReward: null,
    });
  },

  dismiss: () => {
    set({ phase: "idle", lastReward: null, breakEndsAtMs: null });
  },

  tick: () => {
    const state = get();
    if (state.phase === "running") {
      if (
        state.remainingSeconds() <= 0 &&
        Date.now() >= state.completeRetryAtMs
      ) {
        void state.complete();
      }
      return;
    }
    if (state.phase === "break" && state.breakRemainingSeconds() <= 0) {
      set({ phase: "idle", breakEndsAtMs: null });
    }
  },
}));
