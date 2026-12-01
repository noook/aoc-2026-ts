import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { StateStore } from "./state.ts";

let dir: string;
let path: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "aoc-state-"));
  path = join(dir, "state", "state.json");
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("StateStore", () => {
  it("starts empty and persists what it records", () => {
    const store = new StateStore(path);
    expect(store.accepted(1, 1)).toBeUndefined();
    store.recordSubmission(1, 1, "42", "correct");
    expect(new StateStore(path).accepted(1, 1)).toBe("42");
  });

  it("refuses a part that is already solved", () => {
    const store = new StateStore(path);
    store.markAccepted(2, 1, "7");
    expect(store.checkSubmission(2, 1, "8")).toMatchObject({ ok: false });
    expect(store.checkSubmission(2, 2, "8")).toEqual({ ok: true });
  });

  it("refuses a guess that was already rejected", () => {
    const store = new StateStore(path);
    store.recordSubmission(3, 1, "10", "wrong");
    expect(store.checkSubmission(3, 1, "10")).toMatchObject({ ok: false });
    expect(store.checkSubmission(3, 1, "11")).toEqual({ ok: true });
  });

  it("uses too-high and too-low as bounds", () => {
    const store = new StateStore(path);
    store.recordSubmission(4, 1, "100", "too-high");
    store.recordSubmission(4, 1, "20", "too-low");
    expect(store.checkSubmission(4, 1, "150")).toMatchObject({ ok: false });
    expect(store.checkSubmission(4, 1, "100")).toMatchObject({ ok: false });
    expect(store.checkSubmission(4, 1, "19")).toMatchObject({ ok: false });
    expect(store.checkSubmission(4, 1, "50")).toEqual({ ok: true });
    // Text answers are not compared as numbers.
    expect(store.checkSubmission(4, 1, "ABCD")).toEqual({ ok: true });
  });

  it("honours the cool-down, then lets go", () => {
    const store = new StateStore(path);
    const now = Temporal.Instant.from("2026-12-01T10:00:00Z");
    store.setCooldown(60_000, now);
    expect(store.checkSubmission(1, 1, "1", Temporal.Instant.from("2026-12-01T10:00:30Z"))).toMatchObject({
      ok: false,
    });
    expect(store.checkSubmission(1, 1, "1", Temporal.Instant.from("2026-12-01T10:01:01Z"))).toEqual({ ok: true });
  });

  it("explains a file of the wrong shape instead of silently resetting it", () => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, '{"days": 3}');
    expect(() => new StateStore(path)).toThrow(/not a valid state file/);
  });
});
