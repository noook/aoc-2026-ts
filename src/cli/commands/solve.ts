import { formatDuration, padDay } from "../../aoc/calendar.ts";
import { AocError } from "../../aoc/client.ts";
import { dayDir } from "../../aoc/paths.ts";
import { loadPuzzle, type Services } from "../../aoc/sync.ts";
import {
  loadDay,
  PARTS,
  readRealInput,
  runExamples,
  runPart,
  type AnyDay,
  type ExampleResult,
  type PartNumber,
} from "../../runtime/run.ts";
import type { Flags } from "../args.ts";
import { resolveDay } from "../days.ts";
import { bold, dim, FAIL, formatAnswerLine, formatMs, INFO, PASS, UserError, WARN, yellow } from "../ui.ts";

export function parsePart(value: string | undefined): PartNumber | undefined {
  if (value === undefined) return undefined;
  if (value !== "1" && value !== "2") throw new UserError(`--part must be 1 or 2, got "${value}"`);
  return Number(value) as PartNumber;
}

/** `solve` and `submit`. Exit code 1 when an example fails (so it is usable in scripts) or a submission is refused. */
export async function solve(
  services: Services,
  positionals: string[],
  flags: Flags,
  options: { submit: boolean },
): Promise<void> {
  const { config, state } = services;
  const day = resolveDay(config, positionals[0], "current");
  const dir = dayDir(config, day);
  const only = parsePart(flags.part);
  const title = state.title(day);
  console.log(bold(`Day ${padDay(day)}${title ? ` · ${title}` : ""}`));

  const solution = await loadDay(dir);

  // Examples first: a part that fails them is not worth a minute of cool-down on the site.
  let examplesFailed: PartNumber[] = [];
  if (!flags["skip-examples"]) {
    const results = await runExamples(solution, dir, only);
    printExamples(results);
    examplesFailed = results.filter((result) => result.status === "fail").map((result) => result.part);
  }

  const raw = readRealInput(dir);
  if (raw === undefined) {
    console.log(`${WARN} No input.txt: run \`pnpm aoc download ${day}\`.`);
    process.exitCode = 1;
    return;
  }

  console.log(dim("input"));
  const answers = new Map<PartNumber, string>();
  for (const part of PARTS) {
    if (only !== undefined && only !== part) continue;
    if (!solution[`part${part}`]) {
      console.log(`  part ${part}  ${dim("not implemented")}`);
      continue;
    }
    const run = await runPart(solution, part, raw, false);
    if (run.answer === undefined) {
      console.log(`  part ${part}  ${dim("returned undefined: not solved yet")}`);
      continue;
    }
    answers.set(part, run.answer);
    const accepted = state.accepted(day, part);
    const verdict =
      accepted === undefined
        ? ""
        : accepted === run.answer
          ? `  ${PASS} ${dim("accepted by the site")}`
          : `  ${FAIL} accepted answer was ${accepted}`;
    console.log(
      `  part ${part}  ${bold(formatAnswerLine(run.answer))}  ${dim(`${formatMs(run.ms)}, parse ${formatMs(run.parseMs)}`)}${verdict}`,
    );
    if (accepted !== undefined && accepted !== run.answer) process.exitCode = 1;
  }

  if (examplesFailed.length > 0) process.exitCode = 1;
  if (!options.submit) return;

  const target = only ?? PARTS.find((part) => state.accepted(day, part) === undefined && answers.has(part));
  if (target === undefined) {
    console.log(`\n${INFO} Nothing to submit: every part is solved or has no answer yet.`);
    return;
  }
  await submitPart(
    services,
    day,
    solution,
    target,
    answers.get(target),
    examplesFailed.includes(target),
    Boolean(flags.force),
  );
}

async function submitPart(
  services: Services,
  day: number,
  solution: AnyDay,
  part: PartNumber,
  answer: string | undefined,
  examplesFailed: boolean,
  force: boolean,
): Promise<void> {
  const { state, client } = services;
  console.log("");
  if (answer === undefined) {
    console.log(`${FAIL} Part ${part} has no answer to submit.`);
    process.exitCode = 1;
    return;
  }
  if (examplesFailed && !force) {
    console.log(`${FAIL} Part ${part} fails its examples, not submitting (--force to submit anyway).`);
    process.exitCode = 1;
    return;
  }
  const hasCheckedExample = (solution.examples ?? []).some((example) => example[`part${part}`] !== undefined);
  if (!hasCheckedExample)
    console.log(`${WARN} Part ${part} has no example with an expected value: nothing vouches for this answer.`);

  const check = state.checkSubmission(day, part, answer);
  if (!check.ok && !force) {
    console.log(`${FAIL} Not submitting: ${check.reason}`);
    process.exitCode = 1;
    return;
  }

  console.log(`Submitting ${bold(formatAnswerLine(answer))} for part ${part}…`);
  const outcome = await client.submit(day, part, answer);
  switch (outcome.kind) {
    case "correct": {
      state.recordSubmission(day, part, answer, "correct");
      console.log(`${PASS} ${bold("Correct!")} ⭐`);
      await announceNextPart(services, day, part);
      return;
    }
    case "wrong": {
      state.recordSubmission(day, part, answer, outcome.hint ?? "wrong");
      const hint = outcome.hint === "too-high" ? " (too high)" : outcome.hint === "too-low" ? " (too low)" : "";
      if (outcome.waitMs !== undefined) state.setCooldown(outcome.waitMs);
      console.log(
        `${FAIL} Wrong answer${hint}.${outcome.waitMs ? ` The site asks to wait ${formatDuration(outcome.waitMs)}.` : ""}`,
      );
      process.exitCode = 1;
      return;
    }
    case "cooldown": {
      state.setCooldown(outcome.waitMs);
      console.log(
        `${WARN} Too soon: wait ${formatDuration(outcome.waitMs)} before the next try. (Nothing was recorded.)`,
      );
      process.exitCode = 1;
      return;
    }
    case "already-solved": {
      console.log(
        `${WARN} The site says this part is already solved. Run \`pnpm aoc download ${day} --refresh\` to sync your answers.`,
      );
      process.exitCode = 1;
      return;
    }
    case "unknown": {
      console.log(`${WARN} Unrecognised response from the site, nothing was recorded:\n  ${yellow(outcome.text)}`);
      process.exitCode = 1;
      return;
    }
  }
}

/** After part one, the page shows part two: refresh it so `puzzle.md` and the example hints are up to date. */
async function announceNextPart(services: Services, day: number, part: PartNumber): Promise<void> {
  if (part === 2) {
    console.log(dim(`Day ${day} is complete. Merry coding!`));
    return;
  }
  try {
    const puzzle = await loadPuzzle(services, day, { refresh: true });
    console.log(`${INFO} Part two is unlocked and in ${dim(`days/${padDay(day)}/puzzle.md`)}.`);
    const second = puzzle.examples.filter((example) => example.part === 2);
    if (second.length > 0) {
      console.log(dim(`  It has ${second.length} example block(s): \`pnpm aoc examples ${day}\` lists them.`));
    }
  } catch (error) {
    if (!(error instanceof AocError)) throw error;
    console.log(`${WARN} Could not refresh the puzzle: ${error.message}`);
  }
}

function printExamples(results: ExampleResult[]): void {
  if (results.length === 0) {
    console.log(`${INFO} ${dim("no examples declared (add some to `examples` in solution.ts)")}`);
    return;
  }
  console.log(dim("examples"));
  for (const result of results) {
    const where = `${result.label} part ${result.part}`;
    switch (result.status) {
      case "pass":
        console.log(`  ${PASS} ${where} ${dim(`→ ${result.answer}`)}`);
        break;
      case "fail":
        console.log(`  ${FAIL} ${where}: expected ${bold(result.expected)}, got ${bold(result.answer ?? "undefined")}`);
        break;
      case "missing-file":
        console.log(`  ${FAIL} ${where}: the example file is missing or empty`);
        break;
      case "unchecked":
        console.log(`  ${INFO} ${where} ${dim(`→ ${result.answer ?? "undefined"} (no expected value yet)`)}`);
        break;
    }
  }
}
