"use client";

import { create } from "zustand";
import { createClient } from "@/lib/supabase/client";
import { useTaskStore } from "@/lib/tasks/store";
import { useTimerStore } from "@/lib/timer/store";
import type { OccupantInfo, ServerMessage, WireSession } from "./protocol";

export type RoomStatus =
  | "disabled" // no room server configured — solo mode
  | "connecting"
  | "connected"
  | "reconnecting"
  | "full"
  | "unauthorized";

type RoomStore = {
  status: RoomStatus;
  selfSeatId: number | null;
  occupants: OccupantInfo[];
  connect: (roomId: string) => void;
  disconnect: () => void;
};

const PING_INTERVAL_MS = 20_000;
const BACKOFF_BASE_MS = 1_000;
const BACKOFF_CAP_MS = 15_000;

let socket: WebSocket | null = null;
let pingTimer: ReturnType<typeof setInterval> | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let unsubscribeTimer: (() => void) | null = null;
let currentRoomId: string | null = null;
let attempts = 0;
let closedByUser = false;

function wireSessionFromTimer(): WireSession | null {
  const t = useTimerStore.getState();
  if (!t.session || (t.phase !== "running" && t.phase !== "completing")) {
    return null;
  }
  const tasks = useTaskStore.getState().items;
  return {
    startedAt: new Date(t.session.startedAtMs).toISOString(),
    plannedSeconds: t.session.plannedSeconds,
    taskLabel: t.session.taskLabel,
    tasksDone: tasks.filter((task) => task.done).length,
    tasksTotal: tasks.length,
  };
}

async function authToken(): Promise<string | null> {
  const supabase = createClient();
  if (!supabase) {
    // Local dev without Supabase: identify as a dev player so two tabs can
    // still share a room (the server only honors this with DEV_ALLOW_ANON).
    if (process.env.NODE_ENV === "development") {
      let handle = sessionStorage.getItem("deepwell-dev-handle");
      if (!handle) {
        handle = `guest_${Math.floor(1000 + Math.random() * 9000)}`;
        sessionStorage.setItem("deepwell-dev-handle", handle);
      }
      return `dev:${handle}`;
    }
    return null;
  }
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token ?? null;
}

export const useRoomStore = create<RoomStore>((set, get) => ({
  status: "disabled",
  selfSeatId: null,
  occupants: [],

  connect: (roomId) => {
    const base = process.env.NEXT_PUBLIC_ROOM_SERVER_URL;
    if (!base) {
      set({ status: "disabled" });
      return;
    }
    closedByUser = false;
    currentRoomId = roomId;
    attempts = 0;
    set({ status: "connecting" });
    void open(base, roomId, set, get);
  },

  disconnect: () => {
    closedByUser = true;
    currentRoomId = null;
    cleanup();
    set({ status: "disabled", selfSeatId: null, occupants: [] });
  },
}));

function cleanup() {
  if (pingTimer) clearInterval(pingTimer);
  if (reconnectTimer) clearTimeout(reconnectTimer);
  pingTimer = null;
  reconnectTimer = null;
  unsubscribeTimer?.();
  unsubscribeTimer = null;
  if (socket) {
    socket.onclose = null;
    socket.onmessage = null;
    socket.onerror = null;
    try {
      socket.close();
    } catch {
      // already closed
    }
    socket = null;
  }
}

async function open(
  base: string,
  roomId: string,
  set: (partial: Partial<RoomStore>) => void,
  get: () => RoomStore,
) {
  const token = await authToken();
  if (!token || currentRoomId !== roomId) {
    if (!token) set({ status: "unauthorized" });
    return;
  }

  const wsUrl = `${base.replace(/\/$/, "")}/rooms/${roomId}/ws?token=${encodeURIComponent(token)}`;
  const ws = new WebSocket(wsUrl);
  socket = ws;

  ws.onmessage = (event) => {
    let msg: ServerMessage;
    try {
      msg = JSON.parse(event.data as string) as ServerMessage;
    } catch {
      return;
    }
    if (msg.type === "welcome") {
      attempts = 0;
      set({
        status: "connected",
        selfSeatId: msg.seatId,
        occupants: msg.roster,
      });
      sendTimerState();
      // Rebroadcast whenever the local timer or checklist changes.
      unsubscribeTimer?.();
      const unsubTimer = useTimerStore.subscribe((state, prev) => {
        if (state.phase !== prev.phase || state.session !== prev.session) {
          sendTimerState();
        }
      });
      const unsubTasks = useTaskStore.subscribe((state, prev) => {
        if (state.items !== prev.items) sendTimerState();
      });
      unsubscribeTimer = () => {
        unsubTimer();
        unsubTasks();
      };
      if (pingTimer) clearInterval(pingTimer);
      pingTimer = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "ping" }));
        }
      }, PING_INTERVAL_MS);
    } else if (msg.type === "roster") {
      set({ occupants: msg.roster });
    } else if (msg.type === "error") {
      set({ status: msg.code === "full" ? "full" : "unauthorized" });
      closedByUser = true; // don't reconnect into the same rejection
    }
  };

  ws.onclose = () => {
    if (socket !== ws) return;
    cleanup();
    if (closedByUser || currentRoomId !== roomId) return;
    const state = get().status;
    if (state === "full" || state === "unauthorized") return;
    // Reconnect with exponential backoff + jitter.
    attempts += 1;
    const delay =
      Math.min(BACKOFF_CAP_MS, BACKOFF_BASE_MS * 2 ** (attempts - 1)) *
      (0.75 + Math.random() * 0.5);
    set({ status: "reconnecting", selfSeatId: null, occupants: [] });
    reconnectTimer = setTimeout(() => void open(base, roomId, set, get), delay);
  };

  ws.onerror = () => {
    // onclose fires next and owns the retry.
  };
}

function sendTimerState() {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(
      JSON.stringify({ type: "timer", session: wireSessionFromTimer() }),
    );
  }
}

/** Tell the room your look changed (e.g. bought a hat in another tab). */
export function sendAvatarConfig(config: import("./protocol").AvatarConfig) {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ type: "avatar", config }));
  }
}
