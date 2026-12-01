import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { currentYear } from "./calendar.ts";

export interface Config {
  year: number;
  /** Value of the `session` cookie. Undefined until the user fills `.env`. */
  session: string | undefined;
  baseUrl: string;
  userAgent: string;
  /** Repository root: where `days/` and `.aoc/` live. */
  root: string;
}

const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));

function parseYear(value: string | undefined): number | undefined {
  if (value === undefined || value.trim() === "") return undefined;
  const year = Number(value);
  if (!Number.isInteger(year) || year < 2015)
    throw new Error(`Invalid environment: AOC_YEAR must be a year from 2015, got "${value}"`);
  return year;
}

function parseBaseUrl(value: string | undefined): string {
  if (value === undefined || value.trim() === "") return "https://adventofcode.com";
  if (!URL.canParse(value)) throw new Error(`Invalid environment: AOC_BASE_URL is not a URL: "${value}"`);
  return value.trim().replace(/\/+$/, "");
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env, now = Temporal.Now.instant()): Config {
  // People often paste the whole cookie (`session=abc`) from the devtools.
  const session =
    env["AOC_SESSION"]
      ?.trim()
      .replace(/^session=/, "")
      .replace(/;$/, "")
      .trim() || undefined;
  return {
    year: parseYear(env["AOC_YEAR"]) ?? currentYear(now),
    session,
    baseUrl: parseBaseUrl(env["AOC_BASE_URL"]),
    userAgent: env["AOC_USER_AGENT"]?.trim() || "github.com/noook/aoc-2026-ts",
    // Test hook: where `days/` and `.aoc/` live.
    root: env["AOC_ROOT"] || repositoryRoot,
  };
}

/** Reads `.env` of the repository into `process.env` (variables already set win). Silent when there is no file. */
export function loadDotEnv(): void {
  const file = join(repositoryRoot, ".env");
  if (existsSync(file)) process.loadEnvFile(file);
}
