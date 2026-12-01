import { describe, expect, it } from "vitest";
import { currentYear, formatDuration, isUnlocked, parseDay, todaysDay, unlockAt, untilUnlock } from "./calendar.ts";

describe("calendar", () => {
  it("unlocks at midnight in New York (05:00 UTC)", () => {
    expect(unlockAt(2026, 3).toString()).toBe("2026-12-03T05:00:00Z");
    expect(isUnlocked(2026, 3, Temporal.Instant.from("2026-12-03T04:59:59Z"))).toBe(false);
    expect(isUnlocked(2026, 3, Temporal.Instant.from("2026-12-03T05:00:00Z"))).toBe(true);
  });

  it("todaysDay follows the New York date, not the local one", () => {
    expect(todaysDay(2026, Temporal.Instant.from("2026-12-02T04:30:00Z"))).toBe(1);
    expect(todaysDay(2026, Temporal.Instant.from("2026-12-02T05:30:00Z"))).toBe(2);
    expect(todaysDay(2026, Temporal.Instant.from("2026-11-30T12:00:00Z"))).toBeUndefined();
    expect(todaysDay(2026, Temporal.Instant.from("2026-12-28T12:00:00Z"))).toBeUndefined();
    expect(todaysDay(2025, Temporal.Instant.from("2026-12-05T12:00:00Z"))).toBeUndefined();
  });

  it("midnight in New York is 05:00 UTC in winter, 04:00 in summer: no fixed offset assumed", () => {
    expect(unlockAt(2026, 1).toString()).toBe("2026-12-01T05:00:00Z");
    expect(
      Temporal.ZonedDateTime.from({ timeZone: "America/New_York", year: 2026, month: 7, day: 1 })
        .toInstant()
        .toString(),
    ).toBe("2026-07-01T04:00:00Z");
  });

  it("untilUnlock counts down", () => {
    expect(untilUnlock(2026, 3, Temporal.Instant.from("2026-12-03T04:59:00Z"))).toBe(60_000);
  });

  it("currentYear in New York", () => {
    expect(currentYear(Temporal.Instant.from("2027-01-01T03:00:00Z"))).toBe(2026);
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
