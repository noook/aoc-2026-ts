import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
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

const envSchema = z.object({
  AOC_YEAR: z.coerce.number().int().min(2015).optional(),
  AOC_SESSION: z.string().trim().optional(),
  AOC_BASE_URL: z.url().optional(),
  AOC_USER_AGENT: z.string().trim().optional(),
  /** Test hook: where `days/` and `.aoc/` live. Defaults to this repository. */
  AOC_ROOT: z.string().optional(),
});

const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));

export function loadConfig(env: NodeJS.ProcessEnv = process.env, now = new Date()): Config {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    throw new Error(`Invalid environment: ${z.prettifyError(parsed.error)}`);
  }
  const { AOC_YEAR, AOC_SESSION, AOC_BASE_URL, AOC_USER_AGENT, AOC_ROOT } = parsed.data;
  // People often paste the whole cookie (`session=abc`) from the devtools.
  const session = AOC_SESSION?.replace(/^session=/, "").replace(/;$/, "") || undefined;
  return {
    year: AOC_YEAR ?? currentYear(now),
    session,
    baseUrl: (AOC_BASE_URL ?? "https://adventofcode.com").replace(/\/+$/, ""),
    userAgent: AOC_USER_AGENT || "github.com/noook/aoc-2026-ts",
    root: AOC_ROOT || repositoryRoot,
  };
}

/** Reads `.env` of the repository into `process.env` (variables already set win). Silent when there is no file. */
export function loadDotEnv(): void {
  const file = join(repositoryRoot, ".env");
  if (existsSync(file)) process.loadEnvFile(file);
}
