import { describe, expect, it } from "vitest";
import { loadConfig } from "./config.ts";

describe("loadConfig", () => {
  it("defaults to the current year and the real site", () => {
    const config = loadConfig({}, Temporal.Instant.from("2026-12-05T12:00:00Z"));
    expect(config).toMatchObject({ year: 2026, session: undefined, baseUrl: "https://adventofcode.com" });
  });

  it("accepts the cookie pasted with its name", () => {
    expect(loadConfig({ AOC_SESSION: " session=abc123; " }).session).toBe("abc123");
    expect(loadConfig({ AOC_SESSION: "" }).session).toBeUndefined();
  });

  it("reads the year and trims trailing slashes of the base URL", () => {
    const config = loadConfig({ AOC_YEAR: "2024", AOC_BASE_URL: "http://localhost:1234/" });
    expect(config).toMatchObject({ year: 2024, baseUrl: "http://localhost:1234" });
  });

  it("rejects an invalid year", () => {
    expect(() => loadConfig({ AOC_YEAR: "soon" })).toThrow(/Invalid environment/);
  });
});
