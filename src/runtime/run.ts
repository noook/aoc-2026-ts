import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { DEFAULT_EXAMPLE_FILE, INPUT_FILE, SOLUTION_FILE } from "../aoc/paths.ts";
import type { Answer, Example, Part } from "../lib/day.ts";

export type PartNumber = 1 | 2;
export const PARTS: readonly PartNumber[] = [1, 2];

/** A day whatever its input type is: what the CLI needs to run it. */
export interface AnyDay {
  parse: (raw: string) => unknown;
  part1?: Part<never> | undefined;
  part2?: Part<never> | undefined;
  examples?: Example[] | undefined;
}

/** Imports `solution.ts` of a day directory and checks it looks like a day. */
export async function loadDay(dir: string): Promise<AnyDay> {
  const file = join(dir, SOLUTION_FILE);
  if (!existsSync(file)) throw new Error(`${file} does not exist: run \`pnpm aoc new <day>\` first`);
  const module = (await import(pathToFileURL(file).href)) as { default?: Partial<AnyDay> };
  if (typeof module.default?.parse !== "function") {
    throw new Error(`${file} must \`export default defineDay({ parse, part1, part2 })\``);
  }
  return module.default as AnyDay;
}

/** Inputs keep their leading whitespace (grids) but lose the trailing newline the site and editors add. */
export function normalizeInput(text: string): string {
  return text.replace(/\r\n/g, "\n").replace(/\n+$/, "");
}

export function readRealInput(dir: string): string | undefined {
  const file = join(dir, INPUT_FILE);
  return existsSync(file) ? normalizeInput(readFileSync(file, "utf-8")) : undefined;
}

export function exampleLabel(example: Example): string {
  return example.input === undefined ? (example.file ?? DEFAULT_EXAMPLE_FILE) : "inline example";
}

/** `undefined` when the example file does not exist (or is empty): there is nothing to run. */
export function readExampleInput(dir: string, example: Example): string | undefined {
  if (example.input !== undefined) return normalizeInput(example.input);
  const file = join(dir, example.file ?? DEFAULT_EXAMPLE_FILE);
  if (!existsSync(file)) return undefined;
  const text = normalizeInput(readFileSync(file, "utf-8"));
  return text === "" ? undefined : text;
}

export interface PartRun {
  /** Undefined when the part is not implemented or returned nothing. */
  answer: string | undefined;
  /** Time of the part itself, `parse` excluded. */
  ms: number;
  /** Time `parse` took for this run. */
  parseMs: number;
}

export async function runPart(day: AnyDay, part: PartNumber, raw: string, isExample: boolean): Promise<PartRun> {
  const solve = day[`part${part}`];
  if (!solve) return { answer: undefined, ms: 0, parseMs: 0 };
  // Parse again for every part: a part that mutates its input cannot break the other one.
  const parseStart = performance.now();
  const input = day.parse(raw);
  const partStart = performance.now();
  const answer = await (solve as Part<unknown>)(input, { isExample });
  const end = performance.now();
  return {
    answer: answer === undefined ? undefined : formatAnswer(answer),
    ms: end - partStart,
    parseMs: partStart - parseStart,
  };
}

function formatAnswer(answer: Answer): string {
  return String(answer);
}

export type ExampleResult =
  | { status: "pass"; part: PartNumber; label: string; answer: string }
  | { status: "fail"; part: PartNumber; label: string; expected: string; answer: string | undefined }
  /** The part has an expected value but the example file is missing or empty. */
  | { status: "missing-file"; part: PartNumber; label: string }
  /** No expected value yet: nothing to compare. */
  /** No expected value yet: nothing to compare, but the answer is shown. */
  | { status: "unchecked"; part: PartNumber; label: string; answer: string | undefined };

export async function runExamples(day: AnyDay, dir: string, only?: PartNumber): Promise<ExampleResult[]> {
  const results: ExampleResult[] = [];
  for (const example of day.examples ?? []) {
    const label = exampleLabel(example);
    const raw = readExampleInput(dir, example);
    for (const part of PARTS) {
      if (only !== undefined && only !== part) continue;
      const expected = example[`part${part}`];
      if (expected === undefined) {
        if (day[`part${part}`] && raw !== undefined) {
          results.push({ status: "unchecked", part, label, answer: (await runPart(day, part, raw, true)).answer });
        }
        continue;
      }
      if (raw === undefined) {
        results.push({ status: "missing-file", part, label });
        continue;
      }
      const { answer } = await runPart(day, part, raw, true);
      const expectedText = formatAnswer(expected);
      results.push(
        answer === expectedText
          ? { status: "pass", part, label, answer }
          : { status: "fail", part, label, expected: expectedText, answer },
      );
    }
  }
  return results;
}
