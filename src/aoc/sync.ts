import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { unlockAt } from "./calendar.ts";
import type { AocClient } from "./client.ts";
import type { Config } from "./config.ts";
import { dayDir, INPUT_FILE, puzzleHtmlPath, PUZZLE_FILE } from "./paths.ts";
import { parsePuzzle, type Puzzle } from "./puzzle.ts";
import type { StateStore } from "./state.ts";

export interface Services {
  config: Config;
  client: AocClient;
  state: StateStore;
}

function writeFile(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

/**
 * The parsed puzzle page, from the cache unless `refresh` (or nothing is cached).
 * Also writes `days/NN/puzzle.md` and remembers the answers the page says you already gave.
 */
export async function loadPuzzle(
  services: Services,
  day: number,
  options: { refresh?: boolean } = {},
): Promise<Puzzle> {
  const { config, client, state } = services;
  const cache = puzzleHtmlPath(config, day);
  let html: string;
  if (existsSync(cache) && !options.refresh) {
    html = readFileSync(cache, "utf-8");
  } else {
    html = await client.puzzlePage(day);
    writeFile(cache, html);
  }
  const puzzle = parsePuzzle(html);
  if (puzzle.markdown) writeFile(join(dayDir(config, day), PUZZLE_FILE), puzzle.markdown);
  for (const part of [1, 2] as const) {
    const answer = puzzle.solved[part];
    if (answer !== undefined && state.accepted(day, part) === undefined) state.markAccepted(day, part, answer);
  }
  return puzzle;
}

/** The cached puzzle if there is one; never asks the site. */
export function cachedPuzzle(config: Config, day: number): Puzzle | undefined {
  const cache = puzzleHtmlPath(config, day);
  return existsSync(cache) ? parsePuzzle(readFileSync(cache, "utf-8")) : undefined;
}

export type InputStatus = "cached" | "downloaded";

/** Downloads `days/NN/input.txt` once: the site is only asked again with `refresh`. */
export async function loadInput(
  services: Services,
  day: number,
  options: { refresh?: boolean } = {},
): Promise<InputStatus> {
  const { config, client } = services;
  const file = join(dayDir(config, day), INPUT_FILE);
  if (existsSync(file) && !options.refresh) return "cached";
  const text = await client.input(day);
  if (text.trim() === "") throw new Error(`The site returned an empty input for day ${day}`);
  writeFile(file, text);
  return "downloaded";
}

/** Sleeps until the puzzle unlocks (plus a small margin), calling `tick` every second so the CLI can show a countdown. */
export async function waitForUnlock(config: Config, day: number, tick: (remainingMs: number) => void): Promise<void> {
  const target = unlockAt(config.year, day).getTime() + 1500;
  for (let remaining = target - Date.now(); remaining > 0; remaining = target - Date.now()) {
    tick(remaining);
    await new Promise((resolve) => setTimeout(resolve, Math.min(1000, remaining)));
  }
}
