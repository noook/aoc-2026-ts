import * as cheerio from "cheerio";

export type SubmitOutcome =
  | { kind: "correct" }
  | { kind: "wrong"; hint?: "too-high" | "too-low"; waitMs?: number }
  | { kind: "cooldown"; waitMs: number }
  | { kind: "already-solved" }
  | { kind: "unknown"; text: string };

/** Reads the page AoC answers to a submission with. */
export function parseSubmitResponse(html: string): SubmitOutcome {
  const $ = cheerio.load(html);
  const text = $("main").text().replace(/\s+/g, " ").trim();

  if (/That's the right answer/i.test(text)) return { kind: "correct" };
  if (/You gave an answer too recently/i.test(text)) return { kind: "cooldown", waitMs: parseWait(text) };
  if (/not the right answer/i.test(text)) {
    const outcome: SubmitOutcome = { kind: "wrong" };
    if (/too high/i.test(text)) outcome.hint = "too-high";
    else if (/too low/i.test(text)) outcome.hint = "too-low";
    // "Please wait one minute before trying again."
    if (/wait one minute/i.test(text)) outcome.waitMs = 60_000;
    return outcome;
  }
  if (/solving the right level|already complete/i.test(text)) return { kind: "already-solved" };
  return { kind: "unknown", text: text.slice(0, 400) };
}

/** "You have 4m 12s left to wait" is the only wording that gives the time. */
function parseWait(text: string): number {
  const match = /(?:(\d+)h\s*)?(?:(\d+)m\s*)?(?:(\d+)s)?\s+left to wait/i.exec(text);
  if (!match) return 60_000;
  const [hours, minutes, seconds] = [match[1], match[2], match[3]].map((value) => Number(value ?? 0)) as [
    number,
    number,
    number,
  ];
  return ((hours * 60 + minutes) * 60 + seconds) * 1000;
}
