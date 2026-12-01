import { parseArgs } from "node:util";

const options = {
  part: { type: "string", short: "p" },
  submit: { type: "boolean", short: "s" },
  force: { type: "boolean", short: "f" },
  refresh: { type: "boolean", short: "r" },
  wait: { type: "boolean", short: "w" },
  watch: { type: "boolean" },
  all: { type: "boolean", short: "a" },
  store: { type: "boolean" },
  save: { type: "string" },
  as: { type: "string" },
  "no-fetch": { type: "boolean" },
  "skip-examples": { type: "boolean" },
  help: { type: "boolean", short: "h" },
} as const;

export function parseCli(argv: string[]) {
  const { values, positionals } = parseArgs({ args: argv, options, allowPositionals: true, strict: true });
  const [command, ...rest] = positionals;
  return { command, positionals: rest, flags: values };
}

export type Flags = ReturnType<typeof parseCli>["flags"];

export const HELP = `Advent of Code toolkit

Usage: pnpm aoc <command> [day] [options]

  The day defaults to today's puzzle (\`new\`) or to the last day you created (everything else).

Commands
  new [day]        Create days/NN (solution, test, example) and download the puzzle and your input
  download [day]   Fetch the input and the puzzle text (cached; --force / --refresh to ask again)
  read [day]       Print the puzzle as markdown (--refresh to pick up part two once it unlocked)
  examples [day]   List the example blocks found in the puzzle (--save <n> [--as file.txt] writes one)
  solve [day]      Run the examples, then the real input (--part 1|2, --skip-examples, --watch)
  submit [day]     Same as solve, then submit the first part not solved yet (--part 1|2 to choose)
  all              Run every day on its input and compare with the answers the site accepted
  bench [day]      Time the parts (--all for every day, --store to write the table in README.md)
  test [day]       Run the tests with vitest (--watch)

Options
  -p, --part <1|2>     Only this part
  -s, --submit         With solve: submit after running (same as the submit command)
  -f, --force          Overwrite files, or submit even though the examples fail or a guess looks wrong
  -r, --refresh        Download again even if cached
  -w, --wait           Wait for the puzzle to unlock (midnight in New York) before fetching it
      --watch          Re-run when a file changes (solve, test)
      --no-fetch       With new: only create the files, do not touch the network
      --skip-examples  With solve: go straight to the real input
  -h, --help
`;
