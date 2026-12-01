import { basename } from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfig, loadDotEnv } from "../aoc/config.ts";
import { statePath } from "../aoc/paths.ts";
import { StateStore } from "../aoc/state.ts";
import { exampleLabel, loadDay, PARTS, readExampleInput, readRealInput, runPart } from "./run.ts";

/**
 * Registers the tests of one day, from `days/NN/solution.test.ts`:
 * - every example with an expected value must produce it;
 * - when `input.txt` exists and the site accepted an answer, the solution must still produce that answer
 *   (a safety net while refactoring or optimizing). Without an input (CI) these are skipped.
 */
export async function registerDayTests(dir: string): Promise<void> {
  const name = basename(dir);
  const day = await loadDay(dir);
  loadDotEnv();
  const config = loadConfig();
  const number = Number(name);

  describe(`day ${name}`, () => {
    for (const [index, example] of (day.examples ?? []).entries()) {
      for (const part of PARTS) {
        const label = `example ${index + 1} (${exampleLabel(example)}) part ${part}`;
        const expected = example[`part${part}`];
        if (!day[`part${part}`]) {
          it.skip(`${label}: not implemented`, () => {});
          continue;
        }
        if (expected === undefined) {
          // Still run it, so `console.log` shows up in `pnpm dev` and the answer is visible; it just cannot pass or fail.
          it(`${label}: no expected value yet`, async (context) => {
            const raw = readExampleInput(dir, example);
            if (raw === undefined) return context.skip(`${exampleLabel(example)} is missing or empty`);
            const run = await runPart(day, part, raw, true);
            return context.skip(`no expected value yet, returned ${run.answer ?? "undefined"}`);
          });
          continue;
        }
        it(label, async () => {
          const raw = readExampleInput(dir, example);
          expect(raw, `${exampleLabel(example)} is missing or empty`).toBeDefined();
          const run = await runPart(day, part, raw!, true);
          expect(run.answer).toBe(String(expected));
        });
      }
    }

    const raw = readRealInput(dir);
    const state = new StateStore(statePath(config));
    for (const part of PARTS) {
      const accepted = state.accepted(number, part);
      const label = `real input part ${part} still gives the accepted answer`;
      if (raw === undefined || accepted === undefined || !day[`part${part}`]) {
        it.skip(`${label} (no input or no accepted answer)`, () => {});
        continue;
      }
      it(label, async () => {
        const run = await runPart(day, part, raw, false);
        expect(run.answer).toBe(accepted);
      });
    }
  });
}
