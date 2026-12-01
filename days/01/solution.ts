import { defineDay, lines, product, tally } from "#lib";

export default defineDay({
  parse(raw) {
    return lines(raw).map(Number);
  },

  part1(input) {
    const result = tally(input);
    return product(
      [...result.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([key]) => key)
    );
  },

  part2(input) {
    const result = tally(input);
    return product(
      [...result.entries()]
        .sort((a, b) => a[1] - b[1])
        .slice(0, 3)
        .map(([key]) => key)
    );
  },

  // `pnpm aoc solve` runs these before your real input, and `pnpm test` checks them.
  // Fill in the expected values from the puzzle text, part 2 once it unlocks.
  examples: [{ file: "example.txt", part1: 186276, part2: 193050 }],
});
