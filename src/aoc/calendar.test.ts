import { describe, expect, it } from "vitest";
import { currentYear, formatDuration, isUnlocked, parseDay, todaysDay, unlockAt } from "./calendar.ts";

describe("calendar", () => {
  it("unlocks at midnight in New York (05:00 UTC)", () => {
    expect(unlockAt(2026, 3).toISOString()).toBe("2026-12-03T05:00:00.000Z");
    expect(isUnlocked(2026, 3, new Date("2026-12-03T04:59:59Z"))).toBe(false);
    expect(isUnlocked(2026, 3, new Date("2026-12-03T05:00:00Z"))).toBe(true);
  });

  it("todaysDay follows the New York date, not the local one", () => {
    expect(todaysDay(2026, new Date("2026-12-02T04:30:00Z"))).toBe(1);
    expect(todaysDay(2026, new Date("2026-12-02T05:30:00Z"))).toBe(2);
    expect(todaysDay(2026, new Date("2026-11-30T12:00:00Z"))).toBeUndefined();
    expect(todaysDay(2026, new Date("2026-12-28T12:00:00Z"))).toBeUndefined();
    expect(todaysDay(2025, new Date("2026-12-05T12:00:00Z"))).toBeUndefined();
  });

  it("currentYear in New York", () => {
    expect(currentYear(new Date("2027-01-01T03:00:00Z"))).toBe(2026);
  });

  it("formatDuration", () => {
    expect(formatDuration(252_000)).toBe("4m 12s");
    expect(formatDuration(3_600_000)).toBe("1h");
    expect(formatDuration(0)).toBe("0s");
  });

  it("parseDay rejects nonsense", () => {
    expect(parseDay("07")).toBe(7);
    expect(() => parseDay("26")).toThrow(/between 1 and 25/);
    expect(() => parseDay("x")).toThrow(/not a day/);
  });
});
