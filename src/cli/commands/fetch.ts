import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { AocError } from "../../aoc/client.ts";
import { formatDuration, isUnlocked, unlockAt } from "../../aoc/calendar.ts";
import { dayDir, DEFAULT_EXAMPLE_FILE, INPUT_FILE, PUZZLE_FILE } from "../../aoc/paths.ts";
import type { Puzzle } from "../../aoc/puzzle.ts";
import { loadInput, loadPuzzle, waitForUnlock, type Services } from "../../aoc/sync.ts";
import type { Flags } from "../args.ts";
import { resolveDay } from "../days.ts";
import { bold, dim, INFO, PASS, WARN } from "../ui.ts";

/** Fetches puzzle and input of a day, printing what happened. Used by `new` and `download`. */
export async function fetchDay(services: Services, day: number, flags: Flags): Promise<Puzzle | undefined> {
  const { config } = services;
  if (!isUnlocked(config.year, day)) {
    if (!flags.wait) {
      const wait = unlockAt(config.year, day).getTime() - Date.now();
      console.log(`${WARN} Day ${day} unlocks in ${formatDuration(wait)}. Run again then, or use --wait.`);
      return undefined;
    }
    await waitForUnlock(config, day, (remaining) => {
      process.stdout.write(`\r${INFO} Waiting for day ${day}: ${formatDuration(remaining)}   `);
    });
    process.stdout.write("\n");
  }

  let puzzle: Puzzle | undefined;
  try {
    puzzle = await loadPuzzle(services, day, { refresh: Boolean(flags.refresh || flags.force) });
    console.log(
      `${PASS} Puzzle: ${puzzle.title ?? `day ${day}`} ${dim(`days/${String(day).padStart(2, "0")}/${PUZZLE_FILE}`)}`,
    );
  } catch (error) {
    if (!(error instanceof AocError)) throw error;
    console.log(`${WARN} Puzzle text: ${error.message}`);
  }

  if (!config.session) {
    console.log(`${WARN} No AOC_SESSION in .env: the input was not downloaded (see .env.example).`);
    return puzzle;
  }
  const status = await loadInput(services, day, { refresh: Boolean(flags.refresh || flags.force) });
  console.log(`${PASS} Input: ${status === "cached" ? "already there" : "downloaded"} ${dim(INPUT_FILE)}`);
  return puzzle;
}

/** Writes `example.txt` from the first example block of the puzzle, if the file is not there yet. */
export function seedExample(services: Services, day: number, puzzle: Puzzle | undefined): void {
  const file = join(dayDir(services.config, day), DEFAULT_EXAMPLE_FILE);
  const candidate = puzzle?.examples.find((example) => example.part === 1);
  if (!candidate || existsSync(file)) return;
  writeFileSync(file, `${candidate.input}\n`);
  console.log(`${PASS} Example: first code block of the puzzle saved to ${dim(DEFAULT_EXAMPLE_FILE)}`);
  if (candidate.hints.length > 0) {
    console.log(
      `  The text highlights ${bold(candidate.hints.join(", "))} after it: probably the expected part 1 answer.`,
    );
  }
  console.log(dim("  Check it is the example you want (`pnpm aoc examples` lists every block)."));
}

export async function download(services: Services, positionals: string[], flags: Flags): Promise<void> {
  const day = resolveDay(services.config, positionals[0], "current");
  await fetchDay(services, day, flags);
}
