import { spawnSync } from "node:child_process";
import { padDay } from "../../aoc/calendar.ts";
import type { Services } from "../../aoc/sync.ts";
import type { Flags } from "../args.ts";
import { resolveDay } from "../days.ts";

/** Thin wrapper over vitest: `pnpm aoc test 3` runs only `days/03`. */
export function test(services: Services, positionals: string[], flags: Flags): void {
  const args = ["exec", "vitest", flags.watch ? "watch" : "run"];
  if (positionals[0] !== undefined)
    args.push(`days/${padDay(resolveDay(services.config, positionals[0], "current"))}/`);
  const result = spawnSync("pnpm", args, { stdio: "inherit", cwd: services.config.root });
  process.exitCode = result.status ?? 1;
}
