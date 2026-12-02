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

function colorIndex(char: string): number {
  const index = PATTERN.indexOf(char);
  if (index === -1) throw new Error(`Unexpected character: ${char}`);
  return index;
}

function walk(input: string) {
  let position = 0;
  let count = 0;

  for (let i = 0; i < input.length; i++) {
    const char = input[i]!;
    const index = colorIndex(char);

    count += stepsBetween(position, index);
    position = index;
  }

  return count;
}

export default defineDay({
  parse(raw) {
    return raw.trim();
  },

  part1(input) {
    return walk(input);
  },

  part2(input) {
    const remaining = [...input];
    const sorted: string[] = [];
    let position = 0;

    while (remaining.length > 0) {
      let furthest = 0;
      let furthestDistance = -1;

      for (let i = 0; i < remaining.length; i++) {
        const index = indices.get(remaining[i]!)!;
        const distance = (index - position - 1 + PATTERN.length) % PATTERN.length;
        if (distance > furthestDistance) {
          furthest = i;
          furthestDistance = distance;
        }
      }

      const [char] = remaining.splice(furthest, 1);
      sorted.push(char!);
      position = indices.get(char!)!;
    }

    return walk(sorted.join(""));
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
