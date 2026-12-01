import * as cheerio from "cheerio";
import TurndownService from "turndown";

export interface ExampleCandidate {
  part: 1 | 2;
  /** The text of a `<pre><code>` block of the puzzle. Not every block is an input: check before trusting it. */
  input: string;
  /** Values the text highlights right after the block, in the last paragraph that has some. Often the expected answer. */
  hints: string[];
}

export interface Puzzle {
  title: string | undefined;
  /** Number of parts the page shows: 1 until part one is solved, then 2. */
  visibleParts: number;
  markdown: string;
  examples: ExampleCandidate[];
  /** Answers the page says you already gave, keyed by part. Only shown to a logged-in user. */
  solved: Partial<Record<1 | 2, string>>;
}

const turndown = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced", emDelimiter: "*" });
// AoC marks the interesting words with <em>; keep the emphasis, and keep it out of code spans' way.
// Inside code the emphasis would show up as literal asterisks.
turndown.addRule("code", {
  filter: (node) => node.nodeName === "CODE" && node.parentNode?.nodeName !== "PRE",
  replacement: (_content, node) => `\`${node.textContent}\``,
});
const escapeDefault = turndown.escape.bind(turndown);
// "--- Day 1: ... ---" is the title format, not a horizontal rule to protect.
turndown.escape = (text) => escapeDefault(text).replaceAll("\\---", "---");
turndown.addRule("star", {
  filter: (node) => node.nodeName === "EM" && node.className === "star",
  replacement: (content) => `**${content}** ⭐`,
});

export function parsePuzzle(html: string): Puzzle {
  const $ = cheerio.load(html);
  const articles = $("main article.day-desc").toArray();
  const heading = $(articles[0])
    .find("h2")
    .first()
    .text()
    .replace(/^---\s*|\s*---$/g, "")
    .trim();
  const title = heading.replace(/^Day \d+:\s*/, "") || undefined;

  const examples: ExampleCandidate[] = [];
  articles.forEach((article, index) => {
    const part = index === 0 ? 1 : 2;
    $(article)
      .find("pre")
      .each((_, pre) => {
        const input = $(pre).text().replace(/\n+$/, "");
        if (input.length === 0) return;
        examples.push({ part, input, hints: highlightedAfter($, pre) });
      });
  });

  const solved: Puzzle["solved"] = {};
  $("main > p")
    .filter((_, paragraph) => $(paragraph).text().startsWith("Your puzzle answer was"))
    .each((index, paragraph) => {
      if (index > 1) return;
      solved[index === 0 ? 1 : 2] = $(paragraph).find("code").first().text();
    });

  const markdown = articles
    .map((article) => turndown.turndown($.html(article)))
    .join("\n\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return { title, visibleParts: articles.length, markdown: markdown ? `${markdown}\n` : "", examples, solved };
}

function highlightedAfter($: cheerio.CheerioAPI, pre: Parameters<cheerio.CheerioAPI>[0]): string[] {
  let hints: string[] = [];
  // Only paragraphs: list items highlight intermediate values, not the answer.
  $(pre)
    .nextUntil("pre")
    .filter("p")
    .each((_, paragraph) => {
      const found = $(paragraph)
        .find("code em, em code")
        .toArray()
        .map((element) => $(element).text().trim())
        .filter(Boolean);
      if (found.length > 0) hints = found;
    });
  return hints;
}
