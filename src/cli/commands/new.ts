import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { padDay } from "../../aoc/calendar.ts";
import { dayDir, SOLUTION_FILE } from "../../aoc/paths.ts";
import type { Services } from "../../aoc/sync.ts";
import type { Flags } from "../args.ts";
import { resolveDay } from "../days.ts";
import { bold, dim, INFO, PASS } from "../ui.ts";
import { fetchDay, seedExample } from "./fetch.ts";

const templates = new URL("../../templates/", import.meta.url);

export async function newDay(services: Services, positionals: string[], flags: Flags): Promise<void> {
  const { config } = services;
  const day = resolveDay(config, positionals[0], "new");
  const dir = dayDir(config, day);
  mkdirSync(dir, { recursive: true });

  const files = [SOLUTION_FILE, "solution.test.ts"] as const;
  for (const name of files) {
    const target = join(dir, name);
    if (existsSync(target) && !flags.force) {
      console.log(`${INFO} ${dim(`days/${padDay(day)}/${name} already exists, left untouched (--force replaces it)`)}`);
      continue;
    }
    writeFileSync(target, readFileSync(new URL(`${name}.tpl`, templates)));
    console.log(`${PASS} Created ${dim(`days/${padDay(day)}/${name}`)}`);
  }

  if (!flags["no-fetch"]) {
    const puzzle = await fetchDay(services, day, flags);
    seedExample(services, day, puzzle);
  }

  console.log(
    `\nNext: edit ${bold(`days/${padDay(day)}/${SOLUTION_FILE}`)}, then \`pnpm aoc solve ${day}\` (or \`pnpm dev\` to watch the tests).`,
  );
}
