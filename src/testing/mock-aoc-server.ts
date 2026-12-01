import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";

export interface MockAocOptions {
  session: string;
  input: string;
  /** What `GET /<year>/day/<n>` answers, in order of the requests (the last page repeats). */
  pages: string[];
  /** What `POST .../answer` answers for each submitted answer. */
  answers: Record<string, string>;
}

export interface MockAoc {
  baseUrl: string;
  requests: { method: string; path: string; body: string; cookie: string | undefined; userAgent: string | undefined }[];
  close: () => Promise<void>;
}

async function readBody(request: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString("utf-8");
}

/** A local stand-in for adventofcode.com, so the client and the CLI are tested without the real site or a real cookie. */
export async function startMockAoc(options: MockAocOptions): Promise<MockAoc> {
  const requests: MockAoc["requests"] = [];
  let pageIndex = 0;
  const server: Server = createServer(async (request, response) => {
    const body = await readBody(request);
    const path = request.url ?? "";
    const cookie = request.headers.cookie;
    requests.push({ method: request.method ?? "GET", path, body, cookie, userAgent: request.headers["user-agent"] });
    const loggedIn = cookie === `session=${options.session}`;

    if (path.endsWith("/input")) {
      if (!loggedIn) {
        response.writeHead(400).end("Puzzle inputs differ by user.  Please log in to get your puzzle input.");
        return;
      }
      response.writeHead(200).end(options.input);
    } else if (path.endsWith("/answer") && request.method === "POST") {
      if (!loggedIn) {
        response.writeHead(200).end("<main><p>To play, please identify yourself via one of these services:</p></main>");
        return;
      }
      const answer = new URLSearchParams(body).get("answer") ?? "";
      response.writeHead(200).end(options.answers[answer] ?? "<main>?</main>");
    } else if (/\/day\/\d+$/.test(path)) {
      const page = options.pages[Math.min(pageIndex++, options.pages.length - 1)] ?? "";
      response.writeHead(200).end(page);
    } else {
      response.writeHead(404).end("not found");
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    requests,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}
