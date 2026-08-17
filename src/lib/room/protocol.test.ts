import { describe, expect, it } from "vitest";
import {
  assignSeat,
  isWireSession,
  parseClientMessage,
  ROOM_CAPACITY,
} from "./protocol";

describe("assignSeat", () => {
  it("hands out the lowest free seat", () => {
    expect(assignSeat([])).toBe(0);
    expect(assignSeat([0, 1])).toBe(2);
    expect(assignSeat([1, 3])).toBe(0);
    expect(assignSeat([0, 2, 3])).toBe(1);
  });

  it("returns null when the room is full", () => {
    const all = Array.from({ length: ROOM_CAPACITY }, (_, i) => i);
    expect(assignSeat(all)).toBeNull();
  });
});

describe("isWireSession", () => {
  const valid = {
    startedAt: "2026-08-17T03:00:00.000Z",
    plannedSeconds: 1500,
    taskLabel: "writing",
  };

  it("accepts a well-formed session", () => {
    expect(isWireSession(valid)).toBe(true);
  });

  it("rejects hostile or malformed values", () => {
    expect(isWireSession(null)).toBe(false);
    expect(isWireSession({ ...valid, startedAt: "not-a-date" })).toBe(false);
    expect(isWireSession({ ...valid, plannedSeconds: 30 })).toBe(false);
    expect(isWireSession({ ...valid, plannedSeconds: 999999 })).toBe(false);
    expect(isWireSession({ ...valid, taskLabel: "x".repeat(81) })).toBe(false);
  });
});

describe("parseClientMessage", () => {
  it("parses pings and timer updates", () => {
    expect(parseClientMessage(JSON.stringify({ type: "ping" }))).toEqual({
      type: "ping",
    });
    expect(
      parseClientMessage(JSON.stringify({ type: "timer", session: null })),
    ).toEqual({ type: "timer", session: null });
  });

  it("rejects junk", () => {
    expect(parseClientMessage("not json")).toBeNull();
    expect(parseClientMessage(JSON.stringify({ type: "nope" }))).toBeNull();
    expect(
      parseClientMessage(JSON.stringify({ type: "timer", session: 42 })),
    ).toBeNull();
    expect(parseClientMessage(new ArrayBuffer(4))).toBeNull();
  });
});
