import { afterEach, describe, expect, it } from "vitest";
import * as fixtures from "../testing/fixtures.ts";
import { startMockAoc, type MockAoc } from "../testing/mock-aoc-server.ts";
import { AocClient, AocError } from "./client.ts";
import { loadConfig } from "./config.ts";

let mock: MockAoc | undefined;
afterEach(async () => {
  await mock?.close();
  mock = undefined;
});

async function setup(session = "good-cookie") {
  mock = await startMockAoc({
    session: "good-cookie",
    input: "1\n2\n3\n",
    pages: [fixtures.PUZZLE_PART_ONE],
    answers: { "232": fixtures.ANSWER_CORRECT, "1": fixtures.ANSWER_TOO_LOW },
  });
  const config = loadConfig({
    AOC_YEAR: "2015",
    AOC_SESSION: session,
    AOC_BASE_URL: mock.baseUrl,
    AOC_USER_AGENT: "tests",
  });
  return { client: new AocClient(config), mock };
}

describe("AocClient", () => {
  it("downloads the input with the cookie and the user agent", async () => {
    const { client, mock } = await setup();
    expect(await client.input(1)).toBe("1\n2\n3\n");
    expect(mock.requests[0]).toMatchObject({
      path: "/2015/day/1/input",
      cookie: "session=good-cookie",
      userAgent: "tests",
    });
  });

  it("says so when the session is rejected", async () => {
    const { client } = await setup("stale-cookie");
    await expect(client.input(1)).rejects.toMatchObject({ kind: "bad-session" });
  });

  it("says so when there is no session at all, without any request", async () => {
    const { client, mock } = await setup("");
    await expect(client.input(1)).rejects.toMatchObject({ kind: "no-session" });
    expect(mock.requests).toHaveLength(0);
  });

  it("fetches the public puzzle page without a session", async () => {
    const { client } = await setup("");
    expect(await client.puzzlePage(1)).toContain("Not Quite Lisp");
  });

  it("submits as a form and reads the verdict", async () => {
    const { client, mock } = await setup();
    expect(await client.submit(1, 1, "232")).toEqual({ kind: "correct" });
    expect(await client.submit(1, 2, "1")).toMatchObject({ kind: "wrong", hint: "too-low" });
    expect(mock.requests[0]).toMatchObject({ method: "POST", path: "/2015/day/1/answer", body: "level=1&answer=232" });
  });

  it("treats a login page in place of the verdict as a rejected session", async () => {
    const { client } = await setup("stale-cookie");
    await expect(client.submit(1, 1, "232")).rejects.toBeInstanceOf(AocError);
  });

  it("does not even ask for a puzzle that is not unlocked", async () => {
    mock = await startMockAoc({ session: "s", input: "", pages: [], answers: {} });
    const future = loadConfig({
      AOC_YEAR: String(new Date().getFullYear() + 5),
      AOC_SESSION: "s",
      AOC_BASE_URL: mock.baseUrl,
    });
    await expect(new AocClient(future).input(1)).rejects.toMatchObject({ kind: "locked" });
    expect(mock.requests).toHaveLength(0);
  });
});
