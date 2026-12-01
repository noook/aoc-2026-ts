import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Before the first day exists, `pnpm dev` has nothing to run and should not fail.
    passWithNoTests: true,
    projects: [
      // The tooling: parsers, client, CLI. Slow-ish (the end-to-end test spawns the CLI): not needed while solving.
      { test: { name: "tooling", include: ["src/**/*.test.ts"] } },
      // Your days: the examples of each solution, and the accepted answers when an input is there.
      { test: { name: "days", include: ["days/**/*.test.ts"] } },
    ],
  },
});
