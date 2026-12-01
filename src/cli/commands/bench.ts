import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { padDay } from "../../aoc/calendar.ts";
import { dayDir } from "../../aoc/paths.ts";
import type { Services } from "../../aoc/sync.ts";
import { loadDay, PARTS, readRealInput, runPart, type AnyDay, type PartNumber } from "../../runtime/run.ts";
import type { Flags } from "../args.ts";
import { existingDays, resolveDay } from "../days.ts";
import { bold, dim, formatMs, UserError, WARN } from "../ui.ts";
import { parsePart } from "./solve.ts";

/** Runs thrown away before measuring, so the JIT has compiled the hot paths. */
const WARMUP_RUNS = 5;
const MIN_RUNS = 10;
const MAX_RUNS = 10_000;
/** How long the measured runs of one part should take in total. */
const TARGET_MS = 500;
const START_MARKER = "<!-- bench:start -->";
const END_MARKER = "<!-- bench:end -->";

interface Timing {
  median: number;
  min: number;
  runs: number;
}

interface DayTimings {
  day: number;
  parse: Timing;
  parts: Partial<Record<PartNumber, Timing>>;
}

function summarize(samples: number[]): Timing {
  const sorted = samples.toSorted((a, b) => a - b);
  return { median: sorted[Math.floor(sorted.length / 2)] ?? 0, min: sorted[0] ?? 0, runs: sorted.length };
}

/** Warms up, then repeats `measure` until about TARGET_MS were spent (bounded by MIN_RUNS and MAX_RUNS). */
async function sample(measure: () => Promise<number>): Promise<Timing> {
  let estimate = 0;
  for (let run = 0; run < WARMUP_RUNS; run++) estimate = await measure();
  const runs = Math.min(MAX_RUNS, Math.max(MIN_RUNS, Math.ceil(TARGET_MS / Math.max(estimate, 0.001))));
  const samples: number[] = [];
  for (let run = 0; run < runs; run++) samples.push(await measure());
  return summarize(samples);
}

/** Parsing and each part are timed on their own: a part's time never includes `parse`. */
async function timeDay(solution: AnyDay, raw: string, only: PartNumber | undefined): Promise<Omit<DayTimings, "day">> {
  const first = solution.part1 ? 1 : 2;
  const parse = await sample(async () => (await runPart(solution, first, raw, false)).parseMs);
  const parts: Partial<Record<PartNumber, Timing>> = {};
  for (const part of PARTS) {
    if (only !== undefined && only !== part) continue;
    if ((await runPart(solution, part, raw, false)).answer === undefined) continue;
    parts[part] = await sample(async () => (await runPart(solution, part, raw, false)).ms);
  }
  return { parse, parts };
}

export async function bench(services: Services, positionals: string[], flags: Flags): Promise<void> {
  const { config } = services;
  const days = flags.all ? existingDays(config) : [resolveDay(config, positionals[0], "current")];
  const only = parsePart(flags.part);
  const rows: DayTimings[] = [];

  for (const day of days) {
    const dir = dayDir(config, day);
    const raw = readRealInput(dir);
    if (raw === undefined) {
      console.log(`${WARN} Day ${padDay(day)}: no input.txt, skipped`);
      continue;
    }
    const solution = await loadDay(dir);
    if (!solution.part1 && !solution.part2) {
      console.log(`${WARN} Day ${padDay(day)}: no part implemented, skipped`);
      continue;
    }
    const timings = await timeDay(solution, raw, only);
    rows.push({ day, ...timings });
    const show = (label: string, timing: Timing | undefined): string =>
      timing
        ? `${label} ${bold(formatMs(timing.median))} ${dim(`(min ${formatMs(timing.min)}, ${timing.runs} runs)`)}`
        : dim(`${label} -`);
    console.log(
      `${bold(padDay(day))}  ${show("parse", timings.parse)}   ${show("p1", timings.parts[1])}   ${show("p2", timings.parts[2])}`,
    );
  }

  if (flags.store) storeTable(join(config.root, "README.md"), rows);
}

const cell = (timing: Timing | undefined): string => (timing ? `\`${formatMs(timing.median)}\`` : "-");

function storeTable(readme: string, rows: DayTimings[]): void {
  if (!existsSync(readme)) throw new UserError("README.md does not exist.");
  const text = readFileSync(readme, "utf-8");
  const start = text.indexOf(START_MARKER);
  const end = text.indexOf(END_MARKER);
  if (start === -1 || end === -1 || end < start)
    throw new UserError(`README.md needs ${START_MARKER} and ${END_MARKER}.`);

  const table = [
    "| Day | Parse | Part 1 | Part 2 |",
    "| :-: | :-: | :-: | :-: |",
    ...rows.map(
      ({ day, parse, parts }) =>
        `| [${padDay(day)}](./days/${padDay(day)}/solution.ts) | ${cell(parse)} | ${cell(parts[1])} | ${cell(parts[2])} |`,
    ),
  ].join("\n");
  // The input is parsed once for the whole day here, although the CLI parses it again for each part.
  const total = rows.reduce(
    (sum, { parse, parts }) => sum + parse.median + (parts[1]?.median ?? 0) + (parts[2]?.median ?? 0),
    0,
  );
  writeFileSync(
    readme,
    `${text.slice(0, start + START_MARKER.length)}\n\n${table}\n\n**Total: ${formatMs(total)}** (median of each step, parsing counted once)\n\n${text.slice(end)}`,
  );
  console.log(dim("Table written to README.md"));
}
