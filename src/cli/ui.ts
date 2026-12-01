import { styleText } from "node:util";

export const bold = (text: string): string => styleText("bold", text);
export const dim = (text: string): string => styleText("dim", text);
export const green = (text: string): string => styleText("green", text);
export const red = (text: string): string => styleText("red", text);
export const yellow = (text: string): string => styleText("yellow", text);
export const cyan = (text: string): string => styleText("cyan", text);

export const PASS = green("✓");
export const FAIL = red("✗");
export const WARN = yellow("!");
export const INFO = dim("·");

export function formatMs(ms: number): string {
  if (ms < 1) return `${Math.round(ms * 1000)}µs`;
  if (ms < 1000) return `${ms.toFixed(ms < 10 ? 2 : 1)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

/** Prints a possibly multi-line answer under its label (ASCII-art answers). */
export function formatAnswerLine(answer: string): string {
  return answer.includes("\n") ? `\n${answer.replace(/^/gm, "      ")}` : answer;
}

export class UserError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserError";
  }
}
