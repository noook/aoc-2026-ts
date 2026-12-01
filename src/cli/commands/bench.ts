import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { padDay } from "../../aoc/calendar.ts";
import { dayDir } from "../../aoc/paths.ts";
import type { Services } from "../../aoc/sync.ts";
import { loadDay, PARTS, readRealInput, runPart, type PartNumber } from "../../runtime/run.ts";
import type { Flags } from "../args.ts";
import { existingDays, resolveDay } from "../days.ts";
import { bold, dim, formatMs, UserError, WARN } from "../ui.ts";
import { parsePart } from "./solve.ts";

const MIN_RUNS = 5;
const MAX_RUNS = 10_000;
const TARGET_MS = 400;
const START_MARKER = "<!-- bench:start -->";
const END_MARKER = "<!-- bench:end -->";

interface Timing {
  median: number;
  min: number;
  runs: number;
}

async function timePart(
  solution: Awaited<ReturnType<typeof loadDay>>,
  part: PartNumber,
  raw: string,
): Promise<Timing | undefined> {
  const first = await runPart(solution, part, raw, false);
  if (first.answer === undefined) return undefined;
  const runs = Math.min(MAX_RUNS, Math.max(MIN_RUNS, Math.ceil(TARGET_MS / Math.max(first.ms, 0.001))));
  const times: number[] = [];
  for (let index = 0; index < runs; index++) times.push((await runPart(solution, part, raw, false)).ms);
  times.sort((a, b) => a - b);
  return { median: times[Math.floor(times.length / 2)]!, min: times[0]!, runs };
}

export async function bench(services: Services, positionals: string[], flags: Flags): Promise<void> {
  const { config } = services;
  const days = flags.all ? existingDays(config) : [resolveDay(config, positionals[0], "current")];
  const only = parsePart(flags.part);
  const rows: { day: number; timings: Partial<Record<PartNumber, Timing>> }[] = [];

  for (const day of days) {
    const dir = dayDir(config, day);
    const raw = readRealInput(dir);
    if (raw === undefined) {
      console.log(`${WARN} Day ${padDay(day)}: no input.txt, skipped`);
      continue;
    }
    const solution = await loadDay(dir);
    const timings: Partial<Record<PartNumber, Timing>> = {};
    for (const part of PARTS) {
      if (only !== undefined && only !== part) continue;
      const timing = await timePart(solution, part, raw);
      if (timing) timings[part] = timing;
    }
    rows.push({ day, timings });
    const cells = PARTS.map((part) => {
      const timing = timings[part];
      return timing
        ? `p${part} ${bold(formatMs(timing.median))} ${dim(`(min ${formatMs(timing.min)}, ${timing.runs} runs)`)}`
        : dim(`p${part} -`);
    });
    console.log(`${bold(padDay(day))}  ${cells.join("   ")}`);
  }

  if (flags.store) storeTable(join(config.root, "README.md"), rows);
}

function storeTable(readme: string, rows: { day: number; timings: Partial<Record<PartNumber, Timing>> }[]): void {
  if (!existsSync(readme)) throw new UserError("README.md does not exist.");
  const text = readFileSync(readme, "utf-8");
  const start = text.indexOf(START_MARKER);
  const end = text.indexOf(END_MARKER);
  if (start === -1 || end === -1 || end < start)
    throw new UserError(`README.md needs ${START_MARKER} and ${END_MARKER}.`);

  const cell = (timing: Timing | undefined): string => (timing ? `\`${formatMs(timing.median)}\`` : "-");
  const table = [
    "| Day | Part 1 | Part 2 |",
    "| :-: | :-: | :-: |",
    ...rows.map(
      ({ day, timings }) =>
        `| [${padDay(day)}](./days/${padDay(day)}/solution.ts) | ${cell(timings[1])} | ${cell(timings[2])} |`,
    ),
  ].join("\n");
  const total = rows.reduce((sum, { timings }) => sum + (timings[1]?.median ?? 0) + (timings[2]?.median ?? 0), 0);
  writeFileSync(
    readme,
    `${text.slice(0, start + START_MARKER.length)}\n\n${table}\n\n**Total: ${formatMs(total)}** (median of each part)\n\n${text.slice(end)}`,
  );
  console.log(dim("Table written to README.md"));
}
