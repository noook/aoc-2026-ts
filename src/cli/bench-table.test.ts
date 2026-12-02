import { describe, expect, it } from "vitest";
import { mergeRows, parseTable, renderTable } from "./bench-table.ts";

describe("bench table", () => {
  const rows = [
    { day: 1, parse: 0.062, part1: 1.25, part2: 1500 },
    { day: 2, parse: 0.4, part1: 12.5, part2: undefined },
  ];

  it("reads back what it renders", () => {
    expect(parseTable(`\n${renderTable(rows)}\n`)).toEqual([
      { day: 1, parse: 0.062, part1: 1.25, part2: 1500 },
      { day: 2, parse: 0.4, part1: 12.5, part2: undefined },
    ]);
  });

  it("benchmarking one day keeps the other days", () => {
    const merged = mergeRows(rows, [{ day: 2, parse: 0.5, part1: 10, part2: 20 }]);
    expect(merged).toEqual([rows[0], { day: 2, parse: 0.5, part1: 10, part2: 20 }]);
  });

  it("benchmarking one part keeps the other parts of the day", () => {
    const merged = mergeRows(rows, [{ day: 1, parse: 0.07, part1: 2, part2: undefined }]);
    expect(merged[0]).toEqual({ day: 1, parse: 0.07, part1: 2, part2: 1500 });
  });

  it("adds new days in order", () => {
    expect(mergeRows(rows, [{ day: 3, parse: 1 }]).map((row) => row.day)).toEqual([1, 2, 3]);
    expect(
      mergeRows(
        [],
        [
          { day: 5, parse: 1 },
          { day: 4, parse: 1 },
        ],
      ).map((row) => row.day),
    ).toEqual([4, 5]);
  });

  it("totals every row, parse once per day", () => {
    expect(renderTable([{ day: 1, parse: 1, part1: 2, part2: 3 }])).toContain("**Total: 6.00ms**");
  });

  it("ignores text that is not a row", () => {
    expect(parseTable("hello\n| Day | Parse |\n| :-: | :-: |")).toEqual([]);
  });
});
