import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { padDay, parseDay, todaysDay } from "../aoc/calendar.ts";
import type { Config } from "../aoc/config.ts";
import { SOLUTION_FILE } from "../aoc/paths.ts";
import { UserError } from "./ui.ts";

/** Days that have a `solution.ts`, ascending. */
export function existingDays(config: Config): number[] {
  const root = join(config.root, "days");
  if (!existsSync(root)) return [];
  return readdirSync(root)
    .filter((name) => /^\d{2}$/.test(name) && existsSync(join(root, name, SOLUTION_FILE)))
    .map(Number)
    .sort((a, b) => a - b);
}

/**
 * Which day a command is about. An explicit argument always wins. Otherwise:
 * - `new` takes today's puzzle during the event, and the day after the last one outside of it;
 * - everything else takes the last day that exists, which is the one you are working on.
 */
export function resolveDay(config: Config, argument: string | undefined, mode: "new" | "current"): number {
  if (argument !== undefined) {
    try {
      return parseDay(argument);
    } catch (error) {
      throw new UserError((error as Error).message);
    }
  }
  const existing = existingDays(config);
  const latest = existing.at(-1);
  const today = todaysDay(config.year);
  if (mode === "new") {
    const next = today ?? (latest === undefined ? 1 : latest + 1);
    if (next > 25) throw new UserError("Every day already exists. Pass a day number to pick one.");
    return next;
  }
  const current = latest ?? today;
  if (current === undefined) throw new UserError("No day yet: run `pnpm aoc new` first.");
  return current;
}

export function dayLabel(day: number): string {
  return `Day ${padDay(day)}`;
}
