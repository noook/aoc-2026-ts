# Advent of Code 2026 (TypeScript)

## AI policy (read first)

The solutions are written by hand: using AI on a puzzle is discouraged.

- Do not write, sketch, outline or hint at the solution of a puzzle (algorithm, data structure, trick, where a bug is) unless the user says explicitly that he gives up on it. Do not read `days/*/puzzle.md` to solve it either.
- Once a part has been submitted and accepted, reviewing and improving that part's code is fine: readability, idioms, performance. Keep his approach, explain what changes and why, and check `pnpm aoc solve` still gives the accepted answer.
- Work on the tooling (`src/`, CI, docs) is not restricted.

Solutions in `days/NN/solution.ts`, tooling in `src/`. README.md documents the commands and the solution API.

## Rules

- Node 26 runs `.ts` files directly (type stripping): no enums, namespaces or constructor parameter properties; import with the `.ts` extension; `import type` for types.
- Never commit `days/*/input.txt`, `days/*/puzzle.md` or `.aoc/` (all gitignored), nor paste puzzle inputs or puzzle text into issues, PRs or docs. Example files are fine.
- No deprecated APIs: oxlint's type-aware `no-deprecated` enforces it. No runtime validation library: the few inputs (env, `.aoc/state.json`) are checked by hand, because the CLI starts in ~100 ms and a validation library costs more than that of its own.
- Dates and durations use `Temporal` (Node 26, `ESNext.Temporal` lib), not `Date`.
- Heavy imports (cheerio, turndown) are loaded with `await import()` where they are needed: `solve` must not pay for them.
- The CLI never calls adventofcode.com from tests: use `src/testing/mock-aoc-server.ts`. Real requests happen only through `AocClient`, which refuses locked days and sends the repository's User-Agent.
- Cache everything fetched; never loop over requests or poll the site.
- Format with oxfmt (`pnpm format`); `pnpm check` (format, lint, typecheck, knip, tests) must pass before a push.

## Where things go

- A helper that several days could use: `src/lib/*.ts` with a test in `src/lib/lib.test.ts`, exported from `src/lib/index.ts`.
- Behaviour of the CLI: `src/cli/commands/*.ts`; talking to the site or parsing its pages: `src/aoc/*.ts` (pure, tested with fixtures in `src/testing/fixtures.ts`).
- The page fixtures are made-up text with the real HTML structure. If the site changes its markup, update the fixture and the parser together.
