import { execFile } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as fixtures from "../testing/fixtures.ts";
import { startMockAoc, type MockAoc } from "../testing/mock-aoc-server.ts";

const run = promisify(execFile);
const main = join(import.meta.dirname, "main.ts");
const repository = join(import.meta.dirname, "..", "..");

// The sandbox lives inside the repository so that `#lib` resolves from the days created there.
let sandbox: string;
let mock: MockAoc;

beforeAll(async () => {
  mkdirSync(join(repository, ".aoc"), { recursive: true });
  sandbox = mkdtempSync(join(repository, ".aoc", "e2e-"));
  mock = await startMockAoc({
    session: "cookie",
    input: "1\n2\n3\n",
    // Page 1: before solving part one. Page 2: after the correct submission (part two unlocked).
    pages: [fixtures.PUZZLE_PART_ONE_LOGGED_IN, fixtures.PUZZLE_BOTH_PARTS],
    answers: { "6": fixtures.ANSWER_CORRECT, "7": fixtures.ANSWER_TOO_HIGH, "5": fixtures.ANSWER_TOO_LOW },
  });
});

afterAll(async () => {
  await mock.close();
  rmSync(sandbox, { recursive: true, force: true });
});

async function aoc(...args: string[]): Promise<{ stdout: string; code: number }> {
  const env = {
    ...process.env,
    NO_COLOR: "1",
    AOC_ROOT: sandbox,
    AOC_YEAR: "2015",
    AOC_SESSION: "cookie",
    AOC_BASE_URL: mock.baseUrl,
  };
  try {
    const { stdout } = await run(process.execPath, [main, ...args], { env });
    return { stdout, code: 0 };
  } catch (error) {
    const failure = error as { stdout: string; stderr: string; code: number };
    return { stdout: failure.stdout + failure.stderr, code: failure.code };
  }
}

const day1 = (name: string): string => join(sandbox, "days", "01", name);

describe("the daily loop", () => {
  it("new: scaffolds the day, downloads the input and seeds the example", async () => {
    const { stdout, code } = await aoc("new", "1");
    expect(code).toBe(0);
    expect(stdout).toContain("Not Quite Lisp");
    expect(readFileSync(day1("input.txt"), "utf-8")).toBe("1\n2\n3\n");
    expect(readFileSync(day1("example.txt"), "utf-8")).toBe("(())\n()()\n");
    expect(existsSync(day1("solution.ts"))).toBe(true);
    expect(existsSync(day1("solution.test.ts"))).toBe(true);
    expect(readFileSync(day1("puzzle.md"), "utf-8")).toContain("Not Quite Lisp");
    expect(stdout).toContain("0");
  });

  it("new: never overwrites an existing solution", async () => {
    writeFileSync(day1("solution.ts"), readFileSync(day1("solution.ts"), "utf-8") + "// mine\n");
    const { stdout } = await aoc("new", "1", "--no-fetch");
    expect(stdout).toContain("already exists");
    expect(readFileSync(day1("solution.ts"), "utf-8")).toContain("// mine");
  });

  it("download: uses the cache and does not ask again", async () => {
    const before = mock.requests.length;
    await aoc("download", "1");
    expect(mock.requests.length).toBe(before);
  });

  it("solve: runs the template without crashing and says part one is not solved", async () => {
    const { stdout, code } = await aoc("solve", "1");
    expect(code).toBe(0);
    expect(stdout).toContain("not solved yet");
  });

  it("solve: a failing example fails the command", async () => {
    writeFileSync(
      day1("solution.ts"),
      `import { defineDay, lines, sum } from '#lib'
export default defineDay({
  parse: (raw) => lines(raw).map(Number),
  part1: (numbers) => sum(numbers),
  examples: [{ input: '1\\n2', part1: 4 }],
})
`,
    );
    const { stdout, code } = await aoc("solve", "1", "--part", "1");
    expect(code).toBe(1);
    expect(stdout).toContain("expected 4, got 3");
  });

  it("submit: refuses while the example fails", async () => {
    const before = mock.requests.length;
    const { stdout, code } = await aoc("submit", "1", "--part", "1");
    expect(code).toBe(1);
    expect(stdout).toContain("fails its examples");
    expect(mock.requests.length).toBe(before);
  });

  it("submit: a correct answer is recorded and part two is fetched", async () => {
    writeFileSync(
      day1("solution.ts"),
      `import { defineDay, lines, sum } from '#lib'
export default defineDay({
  parse: (raw) => lines(raw).map(Number),
  part1: (numbers) => sum(numbers),
  part2: (numbers) => numbers.length,
  examples: [{ input: '1\\n2', part1: 3, part2: 2 }],
})
`,
    );
    const { stdout, code } = await aoc("submit", "1");
    expect(code).toBe(0);
    expect(stdout).toContain("Correct!");
    expect(stdout).toContain("Part two is unlocked");
    expect(readFileSync(day1("puzzle.md"), "utf-8")).toContain("Part Two");
    const state = JSON.parse(readFileSync(join(sandbox, ".aoc", "2015", "state.json"), "utf-8"));
    expect(state.days["1"].part1.accepted).toBe("6");
  });

  it("solve: now compares with the accepted answer, and `all` agrees", async () => {
    const solved = await aoc("solve", "1");
    expect(solved.stdout).toContain("accepted by the site");
    const everything = await aoc("all");
    expect(everything.code).toBe(0);
    expect(everything.stdout).toContain("01");
  });

  it("submit: the next target is part two, and a part already solved is not resubmitted", async () => {
    const { stdout } = await aoc("submit", "1", "--part", "1");
    expect(stdout).toContain("already solved");
  });

  it("examples: lists the blocks and saves one", async () => {
    const listing = await aoc("examples", "1");
    expect(listing.stdout).toContain("#1");
    expect(listing.stdout).toContain("highlighted after it: 0");
    const saved = await aoc("examples", "1", "--save", "2", "--as", "example2.txt");
    expect(saved.code).toBe(0);
    expect(readFileSync(day1("example2.txt"), "utf-8")).toBe(")))\n");
  });

  it("read: prints the puzzle", async () => {
    expect((await aoc("read", "1")).stdout).toContain("Not Quite Lisp");
  });

  it("bench: times a day", async () => {
    const { stdout, code } = await aoc("bench", "1");
    expect(code).toBe(0);
    expect(stdout).toMatch(/p1 .*runs/);
  });

  it("an unknown command or option is a clear error", async () => {
    expect((await aoc("frobnicate")).stdout).toContain("Unknown command");
    expect((await aoc("solve", "--nope")).stdout).toContain("Unknown option");
  });

  it("a day that is not unlocked is not requested", async () => {
    const before = mock.requests.length;
    const env = {
      ...process.env,
      NO_COLOR: "1",
      AOC_ROOT: sandbox,
      AOC_YEAR: "2999",
      AOC_SESSION: "cookie",
      AOC_BASE_URL: mock.baseUrl,
    };
    const { stdout } = await run(process.execPath, [main, "download", "3"], { env });
    expect(stdout).toContain("unlocks in");
    expect(mock.requests.length).toBe(before);
  });
});
