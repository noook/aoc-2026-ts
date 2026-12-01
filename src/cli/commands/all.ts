import { padDay } from "../../aoc/calendar.ts";
import { dayDir } from "../../aoc/paths.ts";
import type { Services } from "../../aoc/sync.ts";
import { loadDay, PARTS, readRealInput, runPart } from "../../runtime/run.ts";
import { existingDays } from "../days.ts";
import { bold, dim, FAIL, formatAnswerLine, formatMs, PASS, UserError } from "../ui.ts";

/** Runs every day on its real input and compares with what the site accepted. Exit code 1 on any mismatch. */
export async function all(services: Services): Promise<void> {
  const { config, state } = services;
  const days = existingDays(config);
  if (days.length === 0) throw new UserError("No day yet: run `pnpm aoc new` first.");

  let total = 0;
  let mismatches = 0;
  for (const day of days) {
    const dir = dayDir(config, day);
    const raw = readRealInput(dir);
    if (raw === undefined) {
      console.log(`${padDay(day)}  ${dim("no input.txt")}`);
      continue;
    }
    const solution = await loadDay(dir);
    const cells: string[] = [];
    for (const part of PARTS) {
      if (!solution[`part${part}`]) {
        cells.push(dim(`p${part} -`));
        continue;
      }
      const run = await runPart(solution, part, raw, false);
      total += run.ms + run.parseMs;
      if (run.answer === undefined) {
        cells.push(dim(`p${part} unsolved`));
        continue;
      }
      const accepted = state.accepted(day, part);
      const mark = accepted === undefined ? dim("?") : accepted === run.answer ? PASS : FAIL;
      if (accepted !== undefined && accepted !== run.answer) mismatches++;
      cells.push(`p${part} ${bold(formatAnswerLine(run.answer))} ${mark} ${dim(formatMs(run.ms + run.parseMs))}`);
    }
    console.log(`${bold(padDay(day))}  ${cells.join("   ")}`);
  }
  console.log(dim(`\ntotal ${formatMs(total)}  ·  ? = not submitted through the CLI yet`));
  if (mismatches > 0) {
    console.log(`${FAIL} ${mismatches} answer(s) differ from the accepted ones.`);
    process.exitCode = 1;
  }
}
