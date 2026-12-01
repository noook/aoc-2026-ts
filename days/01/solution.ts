import { defineDay, lines, product, tally } from "#lib";

const TOP = 3;

function byFrequency(values: number[], which: "most" | "least"): number[] {
  const direction = which === "most" ? -1 : 1;
  return [...tally(values)]
    .toSorted(([, a], [, b]) => direction * (a - b))
    .slice(0, TOP)
    .map(([value]) => value);
}

export default defineDay({
  parse(raw) {
    return lines(raw).map(Number);
  },

  part1(input) {
    return product(byFrequency(input, "most"));
  },

  part2(input) {
    return product(byFrequency(input, "least"));
  },

  examples: [{ file: "example.txt", part1: 186276, part2: 193050 }],
});
