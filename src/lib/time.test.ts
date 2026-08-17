import { describe, expect, it } from "vitest";
import { formatClock, formatDuration } from "./time";

describe("formatClock", () => {
  it("formats sub-hour durations as MM:SS", () => {
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(59)).toBe("00:59");
    expect(formatClock(60)).toBe("01:00");
    expect(formatClock(25 * 60)).toBe("25:00");
    expect(formatClock(3599)).toBe("59:59");
  });

  it("formats hour-plus durations as H:MM:SS", () => {
    expect(formatClock(3600)).toBe("1:00:00");
    expect(formatClock(5400)).toBe("1:30:00");
    expect(formatClock(90 * 60 + 5)).toBe("1:30:05");
  });

  it("clamps negatives and fractions", () => {
    expect(formatClock(-10)).toBe("00:00");
    expect(formatClock(61.9)).toBe("01:01");
  });
});

describe("formatDuration", () => {
  it("uses the largest sensible unit", () => {
    expect(formatDuration(45)).toBe("45s");
    expect(formatDuration(50 * 60)).toBe("50m");
    expect(formatDuration(3600)).toBe("1h");
    expect(formatDuration(5100)).toBe("1h 25m");
  });
});
