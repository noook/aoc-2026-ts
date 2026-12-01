import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { padDay } from "../../aoc/calendar.ts";
import { dayDir, DEFAULT_EXAMPLE_FILE } from "../../aoc/paths.ts";
import { loadPuzzle, type Services } from "../../aoc/sync.ts";
import type { Flags } from "../args.ts";
import { resolveDay } from "../days.ts";
import { bold, dim, PASS, UserError } from "../ui.ts";

const PREVIEW_LINES = 6;

export async function examples(services: Services, positionals: string[], flags: Flags): Promise<void> {
  const { config } = services;
  const day = resolveDay(config, positionals[0], "current");
  const puzzle = await loadPuzzle(services, day, { refresh: Boolean(flags.refresh) });

  if (flags.save !== undefined) {
    const number = Number(flags.save);
    const candidate = puzzle.examples[number - 1];
    if (!candidate) throw new UserError(`No block ${flags.save}: the puzzle has ${puzzle.examples.length}.`);
    const name = flags.as ?? DEFAULT_EXAMPLE_FILE;
    const target = join(dayDir(config, day), name);
    if (existsSync(target) && !flags.force)
      throw new UserError(`days/${padDay(day)}/${name} exists: pass --force or --as <other file>.`);
    writeFileSync(target, `${candidate.input}\n`);
    console.log(`${PASS} Block ${number} saved to days/${padDay(day)}/${name}`);
    return;
  }

  if (puzzle.examples.length === 0) {
    console.log("No code block found in the puzzle text.");
    return;
  }
  for (const [index, candidate] of puzzle.examples.entries()) {
    const preview = candidate.input.split("\n");
    console.log(`${bold(`#${index + 1}`)} part ${candidate.part} ${dim(`(${preview.length} lines)`)}`);
    for (const line of preview.slice(0, PREVIEW_LINES)) console.log(`   ${line}`);
    if (preview.length > PREVIEW_LINES) console.log(dim(`   … ${preview.length - PREVIEW_LINES} more lines`));
    if (candidate.hints.length > 0) console.log(`   ${dim("highlighted after it:")} ${candidate.hints.join(", ")}`);
  }
  console.log(dim(`\nSave one with: pnpm aoc examples ${day} --save <n> [--as example2.txt]`));
}
