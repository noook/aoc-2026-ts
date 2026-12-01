import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export type SubmissionResult = "correct" | "wrong" | "too-high" | "too-low";

interface Submission {
  answer: string;
  result: SubmissionResult;
  /** ISO instant. */
  at: string;
}

interface PartState {
  /** The answer the site accepted. */
  accepted?: string | undefined;
  submissions: Submission[];
}

interface DayState {
  title?: string | undefined;
  part1?: PartState | undefined;
  part2?: PartState | undefined;
}

interface State {
  /** No submission is allowed before this instant (the site's cool-down). */
  cooldownUntil?: string | undefined;
  days: Record<string, DayState>;
}

export type SubmitCheck = { ok: true } | { ok: false; reason: string };

const RESULTS: ReadonlySet<string> = new Set(["correct", "wrong", "too-high", "too-low"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isInstant(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    Temporal.Instant.from(value);
    return true;
  } catch {
    return false;
  }
}

function isPartState(value: unknown): value is PartState {
  return (
    isRecord(value) &&
    (value["accepted"] === undefined || typeof value["accepted"] === "string") &&
    Array.isArray(value["submissions"]) &&
    value["submissions"].every(
      (item: unknown) =>
        isRecord(item) &&
        typeof item["answer"] === "string" &&
        typeof item["result"] === "string" &&
        RESULTS.has(item["result"]) &&
        isInstant(item["at"]),
    )
  );
}

function isState(value: unknown): value is State {
  return (
    isRecord(value) &&
    (value["cooldownUntil"] === undefined || isInstant(value["cooldownUntil"])) &&
    isRecord(value["days"]) &&
    Object.values(value["days"]).every(
      (day) =>
        isRecord(day) &&
        (day["title"] === undefined || typeof day["title"] === "string") &&
        (day["part1"] === undefined || isPartState(day["part1"])) &&
        (day["part2"] === undefined || isPartState(day["part2"])),
    )
  );
}

function readState(path: string): State {
  let text: string;
  try {
    text = readFileSync(path, "utf-8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { days: {} };
    throw error;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = undefined;
  }
  if (!isState(parsed)) throw new Error(`${path} is not a valid state file (delete it to start over)`);
  return parsed;
}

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

  title(day: number): string | undefined {
    return this.#state.days[String(day)]?.title;
  }

  setTitle(day: number, title: string): void {
    const entry = (this.#state.days[String(day)] ??= {});
    if (entry.title === title) return;
    entry.title = title;
    this.#save();
  }

  /** Remembers an answer the site accepted (from a submission, or read from the puzzle page). */
  markAccepted(day: number, part: 1 | 2, answer: string): void {
    this.#mutatePart(day, part, (entry) => {
      entry.accepted = answer;
    });
  }

  recordSubmission(
    day: number,
    part: 1 | 2,
    answer: string,
    result: SubmissionResult,
    now = Temporal.Now.instant(),
  ): void {
    this.#mutatePart(day, part, (entry) => {
      entry.submissions.push({ answer, result, at: now.toString() });
      if (result === "correct") entry.accepted = answer;
    });
  }

  setCooldown(waitMs: number, now = Temporal.Now.instant()): void {
    this.#state.cooldownUntil = now.add({ milliseconds: waitMs }).toString();
    this.#save();
  }

  cooldownRemaining(now = Temporal.Now.instant()): number {
    const until = this.#state.cooldownUntil;
    return until ? Math.max(0, Temporal.Instant.from(until).epochMilliseconds - now.epochMilliseconds) : 0;
  }

  /** Refuses guesses that cannot be right, so a submission (and its cool-down) is not wasted on them. */
  checkSubmission(day: number, part: 1 | 2, answer: string, now = Temporal.Now.instant()): SubmitCheck {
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

  #part(day: number, part: 1 | 2): PartState | undefined {
    return this.#state.days[String(day)]?.[`part${part}`];
  }

  #mutatePart(day: number, part: 1 | 2, update: (entry: PartState) => void): void {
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
