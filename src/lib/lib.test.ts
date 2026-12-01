import { describe, expect, it } from "vitest";
import {
  add,
  blocks,
  chunk,
  combinations,
  Grid,
  ints,
  lcmAll,
  lines,
  mod,
  PriorityQueue,
  range,
  rangeInclusive,
  reachable,
  shortestPath,
  tally,
  transpose,
  windows,
  gcd,
  pairs,
  permutations,
  memoize,
  digits,
  manhattan,
  turnRight,
  turnLeft,
  charGrid,
  bigInts,
  floats,
  sum,
  product,
  min,
  max,
  words,
  clamp,
} from "./index.ts";

describe("parsing", () => {
  it("lines drops only the trailing newline", () => {
    expect(lines("a\n\nb\n")).toEqual(["a", "", "b"]);
    expect(lines("a\r\nb")).toEqual(["a", "b"]);
  });

  it("blocks splits on blank lines", () => {
    expect(blocks("1\n2\n\n3\n")).toEqual([["1", "2"], ["3"]]);
  });

  it("ints reads negative numbers and ignores the rest", () => {
    expect(ints("move 3 from -2 to 10")).toEqual([3, -2, 10]);
    expect(bigInts("99999999999999999999 -1")).toEqual([99999999999999999999n, -1n]);
    expect(floats("1.5 and -2")).toEqual([1.5, -2]);
  });

  it("digits, words and char grids", () => {
    expect(digits("a1b23")).toEqual([1, 2, 3]);
    expect(words("ab, cd1ef")).toEqual(["ab", "cd", "ef"]);
    expect(charGrid("ab\ncd")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });
});

describe("math", () => {
  it("mod follows the divisor sign", () => {
    expect(mod(-1, 5)).toBe(4);
    expect(mod(7, 5)).toBe(2);
  });

  it("gcd and lcm", () => {
    expect(gcd(12, -18)).toBe(6);
    expect(lcmAll([4, 6, 10])).toBe(60);
  });

  it("aggregates handle large inputs", () => {
    const big = Array.from({ length: 300_000 }, (_, index) => index);
    expect(max(big)).toBe(299_999);
    expect(min(big)).toBe(0);
    expect(sum([1, 2, 3])).toBe(6);
    expect(product([2, 3, 4])).toBe(24);
    expect(clamp(5, 0, 3)).toBe(3);
  });

  it("ranges", () => {
    expect(range(2, 5)).toEqual([2, 3, 4]);
    expect(range(3, 0)).toEqual([3, 2, 1]);
    expect(rangeInclusive(1, 3)).toEqual([1, 2, 3]);
    expect(rangeInclusive(3, 1)).toEqual([3, 2, 1]);
  });
});

describe("collections", () => {
  it("chunk, windows, pairs, combinations, permutations", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(windows([1, 2, 3], 2)).toEqual([
      [1, 2],
      [2, 3],
    ]);
    expect(pairs(["a", "b", "c"])).toEqual([
      ["a", "b"],
      ["a", "c"],
      ["b", "c"],
    ]);
    expect(combinations([1, 2, 3], 2)).toHaveLength(3);
    expect(permutations([1, 2, 3])).toHaveLength(6);
  });

  it("transpose and tally", () => {
    expect(
      transpose([
        [1, 2, 3],
        [4, 5, 6],
      ]),
    ).toEqual([
      [1, 4],
      [2, 5],
      [3, 6],
    ]);
    expect(tally("abca")).toEqual(
      new Map([
        ["a", 2],
        ["b", 1],
        ["c", 1],
      ]),
    );
  });

  it("memoize calls once per key", () => {
    let calls = 0;
    const square = memoize((n: number) => {
      calls++;
      return n * n;
    });
    expect([square(3), square(3), square(4)]).toEqual([9, 9, 16]);
    expect(calls).toBe(2);
  });

  it("PriorityQueue pops in order", () => {
    const queue = new PriorityQueue<number>((a, b) => a - b);
    for (const value of [5, 1, 4, 1, 3, 9, 0]) queue.push(value);
    const out: number[] = [];
    for (let value = queue.pop(); value !== undefined; value = queue.pop()) out.push(value);
    expect(out).toEqual([0, 1, 1, 3, 4, 5, 9]);
    expect(queue.size).toBe(0);
  });
});

describe("grid", () => {
  const grid = Grid.parse("ab\ncd");

  it("reads and bounds", () => {
    expect(grid.get([1, 1])).toBe("d");
    expect(grid.get([2, 0])).toBeUndefined();
    expect(grid.has([-1, 0])).toBe(false);
    expect([grid.width, grid.height]).toEqual([2, 2]);
  });

  it("neighbors stay inside", () => {
    expect(grid.neighbors([0, 0])).toEqual([
      [1, 0],
      [0, 1],
    ]);
    expect(grid.neighbors([0, 0], true)).toHaveLength(3);
  });

  it("find, map and toString", () => {
    expect(grid.find((value) => value === "c")).toEqual([0, 1]);
    expect(Grid.parse("1 2", (char) => (char === " " ? 0 : Number(char))).rows).toEqual([[1, 0, 2]]);
    expect(grid.toString()).toBe("ab\ncd");
  });

  it("vectors", () => {
    expect(add([1, 2], [3, 4])).toEqual([4, 6]);
    expect(manhattan([0, 0], [3, -4])).toBe(7);
    expect(turnRight([0, -1])).toEqual([1, 0]);
    expect(turnLeft([0, -1])).toEqual([-1, 0]);
  });
});

describe("search", () => {
  it("shortestPath finds the cheapest path", () => {
    const edges: Record<string, { state: string; cost: number }[]> = {
      a: [
        { state: "b", cost: 1 },
        { state: "c", cost: 5 },
      ],
      b: [{ state: "c", cost: 1 }],
      c: [{ state: "d", cost: 1 }],
      d: [],
    };
    expect(
      shortestPath({ start: "a", isGoal: (state) => state === "d", neighbors: (state) => edges[state] ?? [] }),
    ).toEqual({ cost: 3, path: ["a", "b", "c", "d"] });
  });

  it("shortestPath returns undefined when unreachable", () => {
    expect(
      shortestPath({ start: 1, isGoal: (n) => n === 99, neighbors: (n) => (n < 5 ? [{ state: n + 1 }] : []) }),
    ).toBeUndefined();
  });

  it("reachable counts steps", () => {
    const seen = reachable(0, (n) => (n < 3 ? [n + 1] : []));
    expect(seen.get(3)?.steps).toBe(3);
    expect(seen.size).toBe(4);
  });
});
