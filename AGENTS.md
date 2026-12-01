# Advent of Code 2026 (TypeScript)

Solutions in `days/NN/solution.ts`, tooling in `src/`. README.md documents the commands and the solution API.

## Rules

- Node 26 runs `.ts` files directly (type stripping): no enums, namespaces or constructor parameter properties; import with the `.ts` extension; `import type` for types.
- Never commit `days/*/input.txt`, `days/*/puzzle.md` or `.aoc/` (all gitignored), nor paste puzzle inputs or puzzle text into issues, PRs or docs. Example files are fine.
- Zod v4 only, no deprecated APIs (`{ error }` not `{ message }`, `z.url()`, `z.iso.datetime()`). oxlint's type-aware `no-deprecated` enforces it.
- The CLI never calls adventofcode.com from tests: use `src/testing/mock-aoc-server.ts`. Real requests happen only through `AocClient`, which refuses locked days and sends the repository's User-Agent.
- Cache everything fetched; never loop over requests or poll the site.
- Format with oxfmt (`pnpm format`); `pnpm check` (format, lint, typecheck, tests) must pass before a push.

## Where things go

- A helper that several days could use: `src/lib/*.ts` with a test in `src/lib/lib.test.ts`, exported from `src/lib/index.ts`.
- Behaviour of the CLI: `src/cli/commands/*.ts`; talking to the site or parsing its pages: `src/aoc/*.ts` (pure, tested with fixtures in `src/testing/fixtures.ts`).
- The page fixtures are made-up text with the real HTML structure. If the site changes its markup, update the fixture and the parser together.
