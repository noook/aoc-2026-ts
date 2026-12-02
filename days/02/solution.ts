import { defineDay, mod } from "#lib";

const PATTERN = "roygbv";
const SIZE = PATTERN.length;

const indices = new Map<string, number>();
for (let i = 0; i < PATTERN.length; i++) {
  indices.set(PATTERN[i]!, i);
}

function stepsBetween(from: number, to: number): number {
  return mod(to - from, SIZE) || SIZE;
}

function walk(colors: number[]): number {
  let position = 0;
  let steps = 0;
  for (const color of colors) {
    steps += stepsBetween(position, color);
    position = color;
  }
  return steps;
}

export default defineDay({
  parse(raw) {
    return Array.from(raw.trim(), (char) => {
      const index = PATTERN.indexOf(char);
      if (index === -1) throw new Error(`Unexpected character: ${char}`);
      return index;
    });
  },

  part1(colors) {
    return walk(colors);
  },

  part2(colors) {
    const left = Array.from({ length: SIZE }, () => 0);
    for (const color of colors) left[color]!++;

    let position = 0;
    let steps = 0;
    for (let remaining = colors.length; remaining > 0;) {
      let next = position;
      while (left[next] === 0) next = mod(next - 1, SIZE);

      steps += stepsBetween(position, next) + (left[next]! - 1) * SIZE;
      remaining -= left[next]!;
      left[next] = 0;
      position = next;
    }

    return steps;
  },

  // `pnpm aoc solve` runs these before your real input, and `pnpm test` checks them.
  // Fill in the expected values from the puzzle text, part 2 once it unlocks.
  examples: [
    { input: "roygbv", part1: 11 },
    { input: "vbgyor", part1: 30 },
    { input: "vvvvvv", part1: 35 },
    { input: "rybryb", part2: 32 },
    { input: "vrvbvg", part2: 33 },
    { input: "groovyyoyo", part2: 55 },
    { input: "roygbvroygbvroygbv", part2: 103 },
  ],
});
