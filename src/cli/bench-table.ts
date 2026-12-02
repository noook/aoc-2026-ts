import { padDay } from "../aoc/calendar.ts";
import { formatMs } from "./ui.ts";

/** One line of the README table. Times are medians in milliseconds; undefined when never measured. */
export interface BenchRow {
  day: number;
  parse?: number | undefined;
  part1?: number | undefined;
  part2?: number | undefined;
}

const UNIT_MS: Record<string, number> = { µs: 0.001, ms: 1, s: 1000 };

function parseCell(cell: string): number | undefined {
  const match = /`([\d.]+)(µs|ms|s)`/.exec(cell);
  return match ? Number(match[1]) * (UNIT_MS[match[2]!] ?? 1) : undefined;
}

/** Reads back the rows of a table written by `renderTable`. Anything else in the text is ignored. */
export function parseTable(text: string): BenchRow[] {
  const rows: BenchRow[] = [];
  for (const line of text.split("\n")) {
    const match = /^\|\s*\[(\d{2})\]\([^)]*\)\s*\|(.*)\|\s*$/.exec(line);
    if (!match) continue;
    const [parse, part1, part2] = match[2]!.split("|").map(parseCell);
    rows.push({ day: Number(match[1]), parse, part1, part2 });
  }
  return rows;
}

/**
 * Puts fresh measurements into the rows already there. A day (or a part) that was not measured this time keeps
 * its old value, so benchmarking one day never erases the others.
 */
export function mergeRows(existing: BenchRow[], measured: BenchRow[]): BenchRow[] {
  const byDay = new Map(existing.map((row) => [row.day, row]));
  for (const row of measured) {
    const previous = byDay.get(row.day);
    byDay.set(row.day, {
      day: row.day,
      parse: row.parse ?? previous?.parse,
      part1: row.part1 ?? previous?.part1,
      part2: row.part2 ?? previous?.part2,
    });
  }
  return [...byDay.values()].toSorted((a, b) => a.day - b.day);
}

const cell = (ms: number | undefined): string => (ms === undefined ? "-" : `\`${formatMs(ms)}\``);

export function renderTable(rows: BenchRow[]): string {
  const table = [
    "| Day | Parse | Part 1 | Part 2 |",
    "| :-: | :-: | :-: | :-: |",
    ...rows.map(
      ({ day, parse, part1, part2 }) =>
        `| [${padDay(day)}](./days/${padDay(day)}/solution.ts) | ${cell(parse)} | ${cell(part1)} | ${cell(part2)} |`,
    ),
  ].join("\n");
  // The input is parsed once for the whole day here, although the CLI parses it again for each part.
  const total = rows.reduce((sum, { parse, part1, part2 }) => sum + (parse ?? 0) + (part1 ?? 0) + (part2 ?? 0), 0);
  return `${table}\n\n**Total: ${formatMs(total)}** (median of each step, parsing counted once)`;
}
