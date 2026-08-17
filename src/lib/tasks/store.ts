"use client";

import { create } from "zustand";
import { createClient } from "@/lib/supabase/client";
import { useTimerStore } from "@/lib/timer/store";

export type TaskItem = {
  id: string;
  label: string;
  done: boolean;
  position: number;
};

type TaskStore = {
  /** Session the current list belongs to. */
  sessionId: string | null;
  items: TaskItem[];
  /** Load (or reset) the list for the active session. */
  syncToSession: (sessionId: string | null) => Promise<void>;
  add: (label: string) => Promise<void>;
  toggle: (id: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
};

export const MAX_TASKS_PER_SESSION = 10;

let localIdCounter = 0;

/**
 * Checklist for the active session. Persisted to Supabase when configured;
 * falls back to in-memory items (dev mode) so the UI always works.
 */
export const useTaskStore = create<TaskStore>((set, get) => ({
  sessionId: null,
  items: [],

  syncToSession: async (sessionId) => {
    if (get().sessionId === sessionId) return;
    set({ sessionId, items: [] });
    if (!sessionId) return;

    const supabase = createClient();
    if (!supabase) return;
    const { data } = await supabase
      .from("tasks")
      .select("id,label,done,position")
      .eq("session_id", sessionId)
      .order("position");
    // The session may have changed while we were fetching.
    if (data && get().sessionId === sessionId) {
      set({ items: data });
    }
  },

  add: async (label) => {
    const { sessionId, items } = get();
    const trimmed = label.trim().slice(0, 80);
    if (!sessionId || !trimmed || items.length >= MAX_TASKS_PER_SESSION) {
      return;
    }

    const position = items.length;
    const supabase = createClient();
    if (!supabase) {
      set({
        items: [
          ...items,
          {
            id: `local-${localIdCounter++}`,
            label: trimmed,
            done: false,
            position,
          },
        ],
      });
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from("tasks")
      .insert({
        session_id: sessionId,
        user_id: user.id,
        label: trimmed,
        position,
      })
      .select("id,label,done,position")
      .single();
    if (data && get().sessionId === sessionId) {
      set({ items: [...get().items, data] });
    }
  },

  toggle: async (id) => {
    const items = get().items.map((t) =>
      t.id === id ? { ...t, done: !t.done } : t,
    );
    set({ items });
    const supabase = createClient();
    const item = items.find((t) => t.id === id);
    if (supabase && item && !id.startsWith("local-")) {
      await supabase.from("tasks").update({ done: item.done }).eq("id", id);
    }
  },

  remove: async (id) => {
    set({ items: get().items.filter((t) => t.id !== id) });
    const supabase = createClient();
    if (supabase && !id.startsWith("local-")) {
      await supabase.from("tasks").delete().eq("id", id);
    }
  },
}));

/** Keep the task list bound to whatever session is live. */
useTimerStore.subscribe((state, prev) => {
  if (state.session?.id !== prev.session?.id) {
    void useTaskStore.getState().syncToSession(state.session?.id ?? null);
  }
});
