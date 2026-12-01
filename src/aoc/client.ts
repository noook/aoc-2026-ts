import { formatDuration, untilUnlock } from "./calendar.ts";
import type { Config } from "./config.ts";
import type { SubmitOutcome } from "./answers.ts";

export type AocErrorKind = "no-session" | "bad-session" | "locked" | "not-found" | "http";

export class AocError extends Error {
  readonly kind: AocErrorKind;

  constructor(kind: AocErrorKind, message: string) {
    super(message);
    this.name = "AocError";
    this.kind = kind;
  }
}

/** The three requests the CLI needs. Nothing here caches: callers decide what is worth asking again. */
export class AocClient {
  readonly #config: Config;

  constructor(config: Config) {
    this.#config = config;
  }

  /** The puzzle page. Public for part one, so it works without a session; with one it also shows part two and your answers. */
  async puzzlePage(day: number): Promise<string> {
    this.#assertUnlocked(day);
    return this.#request(`/${this.#config.year}/day/${day}`, { auth: "optional" });
  }

  async input(day: number): Promise<string> {
    this.#assertUnlocked(day);
    return this.#request(`/${this.#config.year}/day/${day}/input`, { auth: "required" });
  }

  async submit(day: number, part: 1 | 2, answer: string): Promise<SubmitOutcome> {
    this.#assertUnlocked(day);
    const body = new URLSearchParams({ level: String(part), answer });
    const html = await this.#request(`/${this.#config.year}/day/${day}/answer`, {
      auth: "required",
      method: "POST",
      body,
    });
    // Loaded on demand: the HTML parser is the slowest import of the CLI.
    const { parseSubmitResponse } = await import("./answers.ts");
    return parseSubmitResponse(html);
  }

  /** Requesting a locked puzzle is asked against by the AoC maintainers, so it is refused before any request. */
  #assertUnlocked(day: number): void {
    const { year } = this.#config;
    const wait = untilUnlock(year, day);
    if (wait > 0) throw new AocError("locked", `Day ${day} unlocks in ${formatDuration(wait)} (midnight in New York)`);
  }

  async #request(
    path: string,
    options: { auth: "required" | "optional"; method?: "GET" | "POST"; body?: URLSearchParams },
  ): Promise<string> {
    const { session, baseUrl, userAgent } = this.#config;
    if (!session && options.auth === "required") {
      throw new AocError("no-session", "AOC_SESSION is not set: put your session cookie in .env (see .env.example)");
    }
    const headers: Record<string, string> = { "User-Agent": userAgent };
    if (session) headers["Cookie"] = `session=${session}`;
    if (options.body) headers["Content-Type"] = "application/x-www-form-urlencoded";

    const response = await fetch(`${baseUrl}${path}`, {
      method: options.method ?? "GET",
      headers,
      ...(options.body ? { body: options.body } : {}),
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });
    const text = await response.text();

    // An expired or missing session is answered with a redirect, a 400 or the login page depending on the endpoint.
    const rejected =
      (response.status >= 300 && response.status < 400) ||
      response.status === 400 ||
      response.status === 401 ||
      response.status === 403 ||
      // The answer endpoint renders the login page with a 200 when the session is gone.
      (options.method === "POST" && /please log in|identify yourself/i.test(text));
    if (rejected && options.auth === "required") {
      throw new AocError(
        "bad-session",
        "The session cookie was rejected: copy a fresh one from your browser into .env",
      );
    }
    if (response.status === 404) throw new AocError("not-found", `${path} does not exist (yet)`);
    if (!response.ok && !(response.status >= 300 && response.status < 400)) {
      throw new AocError("http", `${path} answered ${response.status}: ${text.slice(0, 200)}`);
    }
    return text;
  }
}
