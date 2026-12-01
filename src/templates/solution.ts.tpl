import { defineDay } from "#lib";

export default defineDay({
  parse(raw) {
    return raw;
  },

  part1(_input) {
    return undefined;
  },

  part2(_input) {
    return undefined;
  },

  // `pnpm aoc solve` runs these before your real input, and `pnpm test` checks them.
  // Fill in the expected values from the puzzle text, part 2 once it unlocks.
  examples: [{ file: "example.txt", part1: undefined, part2: undefined }],
});
