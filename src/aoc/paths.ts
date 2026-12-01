import { join } from "node:path";
import { padDay } from "./calendar.ts";
import type { Config } from "./config.ts";

export function dayDir(config: Config, day: number): string {
  return join(config.root, "days", padDay(day));
}

export const SOLUTION_FILE = "solution.ts";
export const INPUT_FILE = "input.txt";
export const PUZZLE_FILE = "puzzle.md";
export const DEFAULT_EXAMPLE_FILE = "example.txt";

export function cacheDir(config: Config): string {
  return join(config.root, ".aoc", String(config.year));
}

/** The raw puzzle page, so the markdown can be rebuilt without asking the site again. */
export function puzzleHtmlPath(config: Config, day: number): string {
  return join(cacheDir(config), `puzzle-${padDay(day)}.html`);
}

export function statePath(config: Config): string {
  return join(cacheDir(config), "state.json");
}
