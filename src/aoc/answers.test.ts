import { describe, expect, it } from "vitest";
import * as fixtures from "../testing/fixtures.ts";
import { parseSubmitResponse } from "./answers.ts";

describe("parseSubmitResponse", () => {
  it.each([
    ["correct", fixtures.ANSWER_CORRECT, { kind: "correct" }],
    ["wrong", fixtures.ANSWER_WRONG, { kind: "wrong", waitMs: 60_000 }],
    ["too high", fixtures.ANSWER_TOO_HIGH, { kind: "wrong", hint: "too-high", waitMs: 60_000 }],
    ["too low", fixtures.ANSWER_TOO_LOW, { kind: "wrong", hint: "too-low" }],
    [
      "too low after many guesses",
      fixtures.ANSWER_WRONG_AFTER_MANY_GUESSES,
      { kind: "wrong", hint: "too-low", waitMs: 300_000 },
    ],
    ["too soon", fixtures.ANSWER_TOO_SOON, { kind: "cooldown", waitMs: 252_000 }],
    ["already solved", fixtures.ANSWER_ALREADY_DONE, { kind: "already-solved" }],
  ])("%s", (_name, html, expected) => {
    expect(parseSubmitResponse(html)).toEqual(expected);
  });

  it("reports what it does not understand instead of guessing", () => {
    expect(parseSubmitResponse("<main>Something new</main>")).toEqual({ kind: "unknown", text: "Something new" });
  });

  it("reads hours in the cool-down", () => {
    const html = "<main>You gave an answer too recently. You have 1h 2m 3s left to wait.</main>";
    expect(parseSubmitResponse(html)).toEqual({ kind: "cooldown", waitMs: 3_723_000 });
  });
});
