# Advent of Code 2026 in TypeScript

My solutions, plus the tooling around them: scaffold a day, download the puzzle and my input, run the examples, submit the answer.
Node 26 runs the TypeScript directly (no build step), vitest runs the tests.

<!-- bench:start -->

| Day | Parse | Part 1 | Part 2 |
| :-: | :-: | :-: | :-: |
| [01](./days/01/solution.ts) | `61µs` | `53µs` | `73µs` |
| [02](./days/02/solution.ts) | `0µs` | `5µs` | `1.76ms` |

**Total: 1.95ms** (median of each step, parsing counted once)

<!-- bench:end -->

## AI policy

Written by hand. AI is a last resort, when I give up on a puzzle, or a reviewer of a solution once its answer is accepted. See `AGENTS.md`.

## Setup

```sh
npm i -g corepack@latest && corepack enable   # once, for the pinned pnpm
pnpm install
cp .env.example .env
```

Then put your session cookie in `.env` (`AOC_SESSION=`): log in on adventofcode.com, open the browser devtools,
Application (Chrome) or Storage (Firefox) > Cookies > `session`, and copy the value. It lasts about a month.
Without it everything works except downloading the input and submitting.

## A day, start to finish

```sh
pnpm aoc new          # today's puzzle: days/NN/ with solution.ts, the example, your input and puzzle.md
pnpm dev              # vitest in watch mode on your days: the examples re-run on save, `console.log` included
pnpm aoc solve        # examples, then the real input, with timings
pnpm aoc submit       # same, then submits the first part that is not solved yet
```

Before midnight in New York `new` only says when the day unlocks (it never requests a locked puzzle); `pnpm aoc new --wait` sleeps until then and fetches right after.
Once part one is accepted the CLI downloads the page again, so `puzzle.md` has part two. `pnpm aoc read` prints it.

The day defaults to today's puzzle for `new`, and to the last day you created for everything else. Pass a number to pick another: `pnpm aoc solve 3`.

## Writing a solution

`days/NN/solution.ts` default-exports a day. `parse` receives the raw text (trailing newline removed) and is called again for every part, so a part can mutate its input.
A part returns a number, a string or a bigint; `undefined` means "not solved yet" and is skipped everywhere.

```ts
import { defineDay, lines, sum } from "#lib";

export default defineDay({
  parse: (raw) => lines(raw).map(Number),
  part1: (numbers) => sum(numbers),
  part2: (numbers, { isExample }) => (isExample ? 3 : numbers.length),
  examples: [
    { file: "example.txt", part1: 6, part2: 3 }, // days/NN/example.txt, the default
    { input: "1\n2", part1: 3 }, // or inline
  ],
});
```

- **Examples are the tests.** Expected values stay `undefined` until you read them in the puzzle text; the CLI and vitest skip those and say so.
  `new` saves the first code block of the puzzle as `example.txt` and prints the value the text highlights after it, which is usually the expected answer.
  `pnpm aoc examples` lists every block of the puzzle, `--save <n> [--as example2.txt]` writes one.
- **Logging**: `console.log` in a solution shows in `pnpm dev` (verbose reporter: an example without an expected value still runs and shows what it returned), and in `pnpm aoc solve`.
- **Examples with other parameters**: `isExample` tells a part whether it runs on an example (some puzzles change a constant, like the row to inspect).
- **Safety net while refactoring**: once the site accepted an answer, `solve`, `all` and `pnpm test` compare your code with it, so an optimisation that changes a result is caught.
- Helpers for parsing, grids, math, collections and graph search are in `src/lib` and imported from `#lib`: `lines`, `blocks`, `ints`, `Grid`, `PriorityQueue`, `shortestPath`, `lcmAll`...

## Commands

| Command | What it does |
| --- | --- |
| `pnpm aoc new [day]` | Create the day, download puzzle and input, seed `example.txt`. Never overwrites a solution. |
| `pnpm aoc download [day]` | Input and puzzle text. Cached: `--refresh` asks the site again. |
| `pnpm aoc read [day]` | Print the puzzle as markdown. |
| `pnpm aoc examples [day]` | List the example blocks of the puzzle, `--save <n>` to write one. |
| `pnpm aoc solve [day]` | Examples, then the real input. `--part 1\|2`, `--skip-examples`, `--watch`. |
| `pnpm aoc submit [day]` | `solve`, then submit. Refuses when an example fails, or when the guess cannot be right (see below). `--force` overrides. |
| `pnpm aoc all` | Every day on its input, compared with the accepted answers. |
| `pnpm aoc bench [day]` | Median timing of `parse` and of each part, measured apart (a part's time never includes parsing; JIT warm-up runs are discarded). `--all`, and `--store` writes the table between the markers at the top of this file. |
| `pnpm aoc test [day]` | vitest, optionally for one day. `--watch`. |

Other scripts: `pnpm test`, `pnpm lint` (oxlint, type-aware), `pnpm format`, `pnpm typecheck`, `pnpm knip` (unused code), `pnpm check` (all of them, what CI runs; a pre-push hook runs the static ones).

## Being a good citizen of adventofcode.com

- Inputs and puzzle text are gitignored (the author asks not to share them). Examples and solutions are committed.
- The input and each puzzle page are downloaded once and cached; locked days are never requested.
- Every request carries a `User-Agent` that points to this repository. Set `AOC_USER_AGENT` in `.env` to add your contact address, as the site asks.
- Submissions are guarded: nothing is sent for a part that is already solved, an answer that was already rejected, a number the site said was
  too high or too low (or on the wrong side of those bounds), or while the site's cool-down runs. The CLI remembers all of it in `.aoc/`.

## Layout

```
days/NN/            solution.ts, solution.test.ts, example.txt (committed) / input.txt, puzzle.md (gitignored)
src/lib/            helpers for solutions, imported as #lib
src/aoc/            adventofcode.com: client, puzzle page parser, answer parser, cached state
src/runtime/        loads and runs a day, vitest registration
src/cli/            the pnpm aoc commands
src/testing/        a local stand-in for the site, used by the tests
.aoc/               local cache: puzzle pages, accepted and rejected answers (gitignored)
```
