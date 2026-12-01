/** Splits on newlines, keeping empty lines. A trailing newline is not a line. */
export function lines(raw: string): string[] {
  return raw.replace(/\r\n/g, "\n").replace(/\n+$/, "").split("\n");
}

/** Splits on blank lines: the usual "groups separated by an empty line" layout. Each block is a list of lines. */
export function blocks(raw: string): string[][] {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/\n+$/, "")
    .split(/\n{2,}/)
    .map((block) => block.split("\n"));
}

/** Every integer found in the text, minus signs included: `ints('move 3 from -2')` is `[3, -2]`. */
export function ints(text: string): number[] {
  return Array.from(text.matchAll(/-?\d+/g), (match) => Number(match[0]));
}

/** Same as `ints`, for values that do not fit in a double. */
export function bigInts(text: string): bigint[] {
  return Array.from(text.matchAll(/-?\d+/g), (match) => BigInt(match[0]));
}

/** Every number found in the text, decimals included. */
export function floats(text: string): number[] {
  return Array.from(text.matchAll(/-?\d+(?:\.\d+)?/g), (match) => Number(match[0]));
}

export function words(text: string): string[] {
  return text.match(/[A-Za-z]+/g) ?? [];
}

/** `'1234'` becomes `[1, 2, 3, 4]`. */
export function digits(text: string): number[] {
  return Array.from(text.matchAll(/\d/g), (match) => Number(match[0]));
}

/** A character grid: `grid[y][x]`. */
export function charGrid(raw: string): string[][] {
  return lines(raw).map((line) => Array.from(line));
}

/** A grid of single digits: `grid[y][x]`. */
export function digitGrid(raw: string): number[][] {
  return lines(raw).map((line) => digits(line));
}
