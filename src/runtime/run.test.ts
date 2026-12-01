import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { defineDay } from "../lib/day.ts";
import { normalizeInput, readExampleInput, runExamples, runPart } from "./run.ts";

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "aoc-run-"));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const day = defineDay({
  parse: (raw) => raw.split("\n").map(Number),
  part1: (numbers) => numbers.reduce((a, b) => a + b, 0),
  part2: (numbers, { isExample }) => (isExample ? "example" : numbers.length),
});

describe("inputs", () => {
  it("drops trailing newlines only", () => {
    expect(normalizeInput("  a\n b\r\n\n")).toBe("  a\n b");
  });

  it("reads example files, inline examples, and tells when there is nothing", () => {
    writeFileSync(join(dir, "example.txt"), "1\n2\n");
    writeFileSync(join(dir, "empty.txt"), "\n");
    expect(readExampleInput(dir, {})).toBe("1\n2");
    expect(readExampleInput(dir, { input: "5\n" })).toBe("5");
    expect(readExampleInput(dir, { file: "empty.txt" })).toBeUndefined();
    expect(readExampleInput(dir, { file: "absent.txt" })).toBeUndefined();
  });
});

describe("runPart", () => {
  it("stringifies answers and passes the example flag", async () => {
    expect((await runPart(day, 1, "1\n2", false)).answer).toBe("3");
    expect((await runPart(day, 2, "1\n2", true)).answer).toBe("example");
    expect((await runPart(day, 2, "1\n2", false)).answer).toBe("2");
  });

  it("returns no answer for a missing or empty part", async () => {
    expect((await runPart({ parse: (raw) => raw }, 1, "x", false)).answer).toBeUndefined();
    expect((await runPart({ parse: (raw) => raw, part1: () => undefined }, 1, "x", false)).answer).toBeUndefined();
  });

  it("parses again for each part, so one part cannot corrupt the other", async () => {
    const mutating = defineDay({
      parse: (raw) => raw.split(","),
      part1: (items) => items.pop(),
      part2: (items) => items.length,
    });
    expect((await runPart(mutating, 2, "a,b,c", false)).answer).toBe("3");
    expect((await runPart(mutating, 1, "a,b,c", false)).answer).toBe("c");
    expect((await runPart(mutating, 2, "a,b,c", false)).answer).toBe("3");
  });

  it("awaits async parts", async () => {
    const asynchronous = defineDay({ parse: (raw) => raw, part1: async () => 12n });
    expect((await runPart(asynchronous, 1, "", false)).answer).toBe("12");
  });
});

describe("runExamples", () => {
  it("reports pass, fail, unchecked and missing files", async () => {
    writeFileSync(join(dir, "example.txt"), "1\n2\n");
    const results = await runExamples(
      { ...day, examples: [{ part1: 3, part2: "wrong" }, { file: "nope.txt", part1: 1 }, { input: "4" }] },
      dir,
    );
    expect(results.map(({ status, part }) => `${part}:${status}`)).toEqual([
      "1:pass",
      "2:fail",
      "1:missing-file",
      "1:unchecked",
      "2:unchecked",
    ]);
  });

  it("can be limited to one part", async () => {
    const results = await runExamples({ ...day, examples: [{ input: "1", part1: 1, part2: "example" }] }, dir, 2);
    expect(results).toEqual([{ status: "pass", part: 2, label: "inline example", answer: "example" }]);
  });
});
