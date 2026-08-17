import { describe, expect, it } from "vitest";
import { coinsForSession, nextStreak } from "./economy";

describe("coinsForSession", () => {
  it("pays 1 coin per planned minute", () => {
    expect(coinsForSession(60)).toBe(1);
    expect(coinsForSession(25 * 60)).toBe(25);
    expect(coinsForSession(49 * 60)).toBe(49);
  });

  it("adds the 50-minute bonus", () => {
    expect(coinsForSession(50 * 60)).toBe(60); // 50 + 10
    expect(coinsForSession(89 * 60)).toBe(99); // 89 + 10
  });

  it("stacks the 90-minute bonus on top", () => {
    expect(coinsForSession(90 * 60)).toBe(125); // 90 + 10 + 25
    expect(coinsForSession(120 * 60)).toBe(155); // 120 + 10 + 25
  });

  it("floors partial minutes", () => {
    expect(coinsForSession(90)).toBe(1);
    expect(coinsForSession(119)).toBe(1);
  });
});

describe("nextStreak", () => {
  it("keeps the streak on a same-day session", () => {
    expect(nextStreak(4, "2026-08-17", "2026-08-17")).toBe(4);
  });

  it("grows the streak on consecutive days", () => {
    expect(nextStreak(4, "2026-08-16", "2026-08-17")).toBe(5);
  });

  it("handles month boundaries", () => {
    expect(nextStreak(2, "2026-07-31", "2026-08-01")).toBe(3);
  });

  it("resets after a gap or for first-timers", () => {
    expect(nextStreak(9, "2026-08-10", "2026-08-17")).toBe(1);
    expect(nextStreak(0, null, "2026-08-17")).toBe(1);
  });
});
