import { describe, expect, it } from "vitest";
import { PUZZLE_BOTH_PARTS, PUZZLE_COMPLETE, PUZZLE_PART_ONE } from "../testing/fixtures.ts";
import { parsePuzzle } from "./puzzle.ts";

describe("parsePuzzle", () => {
  it("reads the title, the example blocks and the highlighted values after them", () => {
    const puzzle = parsePuzzle(PUZZLE_PART_ONE);
    expect(puzzle.title).toBe("Not Quite Lisp");
    expect(puzzle.visibleParts).toBe(1);
    expect(puzzle.examples).toEqual([
      { part: 1, input: "(())\n()()", hints: ["0"] },
      { part: 1, input: ")))", hints: ["-3"] },
    ]);
    expect(puzzle.solved).toEqual({});
  });

  it("ignores values highlighted in list items", () => {
    const [first] = parsePuzzle(PUZZLE_PART_ONE).examples;
    expect(first?.hints).not.toContain("1");
  });

  it("tells the parts apart once part two is visible", () => {
    const puzzle = parsePuzzle(PUZZLE_BOTH_PARTS);
    expect(puzzle.visibleParts).toBe(2);
    expect(puzzle.examples.filter((example) => example.part === 2)).toEqual([
      { part: 2, input: "()())", hints: ["5"] },
    ]);
    expect(puzzle.solved).toEqual({ 1: "232" });
  });

  it("reads both answers you already gave", () => {
    expect(parsePuzzle(PUZZLE_COMPLETE).solved).toEqual({ 1: "232", 2: "1783" });
  });

  it("renders markdown with fenced examples and emphasis", () => {
    const { markdown } = parsePuzzle(PUZZLE_PART_ONE);
    expect(markdown).toContain("## --- Day 1: Not Quite Lisp ---");
    expect(markdown).toContain("```\n(())\n()()\n```");
    expect(markdown).toContain("*trying*");
    expect(markdown).not.toContain("identify yourself");
  });

  it("does not choke on a page without a puzzle", () => {
    const puzzle = parsePuzzle("<html><body><main>Nope</main></body></html>");
    expect(puzzle).toMatchObject({ title: undefined, visibleParts: 0, examples: [], markdown: "" });
  });
});
