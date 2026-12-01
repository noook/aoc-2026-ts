import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { z } from "zod";

const submissionSchema = z.object({
  answer: z.string(),
  result: z.enum(["correct", "wrong", "too-high", "too-low"]),
  at: z.iso.datetime(),
});

const partSchema = z.object({
  /** The answer the site accepted. */
  accepted: z.string().optional(),
  submissions: z.array(submissionSchema).default([]),
});

const stateSchema = z.object({
  /** No submission is allowed before this instant (the site's cool-down). */
  cooldownUntil: z.iso.datetime().optional(),
  days: z.record(z.string(), z.object({ part1: partSchema.optional(), part2: partSchema.optional() })).default({}),
});

type State = z.infer<typeof stateSchema>;
export type Submission = z.infer<typeof submissionSchema>;
export type SubmissionResult = Submission["result"];

export type SubmitCheck = { ok: true } | { ok: false; reason: string };

/** What the CLI remembers between runs: accepted answers (so refactors can be checked against them) and rejected guesses. */
export class StateStore {
  readonly #path: string;
  #state: State;

  constructor(path: string) {
    this.#path = path;
    this.#state = readState(path);
  }

  accepted(day: number, part: 1 | 2): string | undefined {
    return this.#part(day, part)?.accepted;
  }

  /** Remembers an answer the site accepted (from a submission, or read from the puzzle page). */
  markAccepted(day: number, part: 1 | 2, answer: string): void {
    this.#mutatePart(day, part, (entry) => {
      entry.accepted = answer;
    });
  }

  recordSubmission(day: number, part: 1 | 2, answer: string, result: SubmissionResult, now = new Date()): void {
    this.#mutatePart(day, part, (entry) => {
      entry.submissions.push({ answer, result, at: now.toISOString() });
      if (result === "correct") entry.accepted = answer;
    });
  }

  setCooldown(waitMs: number, now = new Date()): void {
    this.#state.cooldownUntil = new Date(now.getTime() + waitMs).toISOString();
    this.#save();
  }

  cooldownRemaining(now = new Date()): number {
    const until = this.#state.cooldownUntil;
    return until ? Math.max(0, new Date(until).getTime() - now.getTime()) : 0;
  }

  /** Refuses guesses that cannot be right, so a submission (and its cool-down) is not wasted on them. */
  checkSubmission(day: number, part: 1 | 2, answer: string, now = new Date()): SubmitCheck {
    const entry = this.#part(day, part);
    if (entry?.accepted !== undefined) {
      return entry.accepted === answer
        ? { ok: false, reason: `Part ${part} is already solved with this answer.` }
        : { ok: false, reason: `Part ${part} is already solved (accepted answer: ${entry.accepted}).` };
    }
    const remaining = this.cooldownRemaining(now);
    if (remaining > 0) return { ok: false, reason: `The site asked to wait: ${Math.ceil(remaining / 1000)}s left.` };

    const previous = entry?.submissions ?? [];
    if (previous.some((submission) => submission.answer === answer)) {
      return { ok: false, reason: `${answer} was already rejected for part ${part}.` };
    }
    const value = Number(answer);
    if (answer.trim() !== "" && Number.isFinite(value)) {
      const lowestTooHigh = Math.min(...previous.filter((s) => s.result === "too-high").map((s) => Number(s.answer)));
      const highestTooLow = Math.max(...previous.filter((s) => s.result === "too-low").map((s) => Number(s.answer)));
      if (value >= lowestTooHigh)
        return { ok: false, reason: `${answer} is not below ${lowestTooHigh}, which was too high.` };
      if (value <= highestTooLow)
        return { ok: false, reason: `${answer} is not above ${highestTooLow}, which was too low.` };
    }
    return { ok: true };
  }

  #part(day: number, part: 1 | 2): z.infer<typeof partSchema> | undefined {
    return this.#state.days[String(day)]?.[`part${part}`];
  }

  #mutatePart(day: number, part: 1 | 2, update: (entry: z.infer<typeof partSchema>) => void): void {
    const days = (this.#state.days[String(day)] ??= {});
    const entry = (days[`part${part}`] ??= { submissions: [] });
    update(entry);
    this.#save();
  }

  #save(): void {
    mkdirSync(dirname(this.#path), { recursive: true });
    const temporary = `${this.#path}.tmp`;
    writeFileSync(temporary, `${JSON.stringify(this.#state, null, 2)}\n`);
    renameSync(temporary, this.#path);
  }
}

function readState(path: string): State {
  let text: string;
  try {
    text = readFileSync(path, "utf-8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return stateSchema.parse({});
    throw error;
  }
  const parsed = stateSchema.safeParse(JSON.parse(text));
  if (!parsed.success)
    throw new Error(`${path} is not a valid state file (delete it to start over): ${z.prettifyError(parsed.error)}`);
  return parsed.data;
}
