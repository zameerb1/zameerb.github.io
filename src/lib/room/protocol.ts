/**
 * Wire protocol between the web app and the room server (Durable Object).
 * This file is imported by BOTH tsconfigs (app + server/room) — keep it to
 * plain types and pure functions with no DOM or Workers dependencies.
 */

export const ROOM_CAPACITY = 10;

export const AVATAR_SLOTS = ["hat", "hair", "top", "desk"] as const;
export type AvatarSlot = (typeof AVATAR_SLOTS)[number];
export type AvatarConfig = Partial<Record<AvatarSlot, string>>;

/** Sanitize an unknown value (DB json or wire data) into an AvatarConfig. */
export function parseAvatarConfig(value: unknown): AvatarConfig {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {};
  }
  const config: AvatarConfig = {};
  for (const slot of AVATAR_SLOTS) {
    const slug = (value as Record<string, unknown>)[slot];
    if (
      typeof slug === "string" &&
      slug.length >= 3 &&
      slug.length <= 40 &&
      /^[a-z0-9_]+$/.test(slug)
    ) {
      config[slot] = slug;
    }
  }
  return config;
}

/** Cosmetic timer info relayed to other players. Coins are never involved:
 * payouts are validated server-side in Supabase, so a forged wire session
 * can only ever fake what bystanders see. */
export type WireSession = {
  /** ISO timestamp (server clock, from Supabase). */
  startedAt: string;
  plannedSeconds: number;
  taskLabel: string;
  /** Checklist progress shown on the nameplate (optional). */
  tasksDone?: number;
  tasksTotal?: number;
};

export type OccupantInfo = {
  seatId: number;
  userId: string;
  handle: string;
  session: WireSession | null;
  avatarConfig: AvatarConfig;
};

export type ClientMessage =
  | { type: "timer"; session: WireSession | null }
  | { type: "avatar"; config: AvatarConfig }
  | { type: "ping" };

export type ServerMessage =
  | { type: "welcome"; seatId: number; roster: OccupantInfo[] }
  | { type: "roster"; roster: OccupantInfo[] }
  | { type: "pong" }
  | { type: "error"; code: "full" | "unauthorized" };

export function isWireSession(value: unknown): value is WireSession {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  const countsValid = (["tasksDone", "tasksTotal"] as const).every(
    (key) =>
      v[key] === undefined ||
      (typeof v[key] === "number" &&
        Number.isInteger(v[key]) &&
        v[key] >= 0 &&
        v[key] <= 100),
  );
  return (
    countsValid &&
    typeof v.startedAt === "string" &&
    !Number.isNaN(Date.parse(v.startedAt)) &&
    typeof v.plannedSeconds === "number" &&
    v.plannedSeconds >= 60 &&
    v.plannedSeconds <= 14400 &&
    typeof v.taskLabel === "string" &&
    v.taskLabel.length <= 80
  );
}

export function parseClientMessage(raw: unknown): ClientMessage | null {
  if (typeof raw !== "string") return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof data !== "object" || data === null) return null;
  const msg = data as Record<string, unknown>;
  if (msg.type === "ping") return { type: "ping" };
  if (msg.type === "timer") {
    if (msg.session === null) return { type: "timer", session: null };
    if (isWireSession(msg.session)) {
      return { type: "timer", session: msg.session };
    }
  }
  if (msg.type === "avatar") {
    return { type: "avatar", config: parseAvatarConfig(msg.config) };
  }
  return null;
}

/** Lowest free seat id, or null when the room is full. */
export function assignSeat(
  occupied: Iterable<number>,
  capacity: number = ROOM_CAPACITY,
): number | null {
  const taken = new Set(occupied);
  for (let seatId = 0; seatId < capacity; seatId++) {
    if (!taken.has(seatId)) return seatId;
  }
  return null;
}
