/** A position as `[x, y]`. `x` grows to the right, `y` grows downwards, like the text of the input. */
export type Point = readonly [x: number, y: number];

export const UP: Point = [0, -1];
export const RIGHT: Point = [1, 0];
export const DOWN: Point = [0, 1];
export const LEFT: Point = [-1, 0];
/** Clockwise from up. */
export const DIRECTIONS_4: readonly Point[] = [UP, RIGHT, DOWN, LEFT];
/** Clockwise from up, diagonals in between. */
export const DIRECTIONS_8: readonly Point[] = [UP, [1, -1], RIGHT, [1, 1], DOWN, [-1, 1], LEFT, [-1, -1]];

export function add(a: Point, b: Point): Point {
  return [a[0] + b[0], a[1] + b[1]];
}

export function manhattan(a: Point, b: Point): number {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
}

/** A string key, to put points in a `Set` or `Map`. */
export function pointKey(point: Point): string {
  return `${point[0]},${point[1]}`;
}

export function turnRight(direction: Point): Point {
  return [0 - direction[1], direction[0]];
}

export function turnLeft(direction: Point): Point {
  return [direction[1], 0 - direction[0]];
}

export class Grid<T> {
  readonly rows: T[][];

  constructor(rows: T[][]) {
    this.rows = rows;
  }

  /** `Grid.parse(raw)` reads characters; pass `cell` to convert them. */
  static parse(raw: string): Grid<string>;
  static parse<T>(raw: string, cell: (char: string, point: Point) => T): Grid<T>;
  static parse<T>(raw: string, cell?: (char: string, point: Point) => T): Grid<string> | Grid<T> {
    const rows = raw
      .replace(/\r\n/g, "\n")
      .replace(/\n+$/, "")
      .split("\n")
      .map((line, y) => Array.from(line, (char, x) => (cell ? cell(char, [x, y]) : char)));
    return new Grid(rows) as unknown as Grid<T>;
  }

  get height(): number {
    return this.rows.length;
  }

  get width(): number {
    return this.rows[0]?.length ?? 0;
  }

  has([x, y]: Point): boolean {
    return y >= 0 && y < this.rows.length && x >= 0 && x < (this.rows[y]?.length ?? 0);
  }

  get([x, y]: Point): T | undefined {
    return this.rows[y]?.[x];
  }

  set([x, y]: Point, value: T): void {
    const row = this.rows[y];
    if (row && x >= 0 && x < row.length) row[x] = value;
  }

  /** Neighbours that are inside the grid. */
  neighbors(point: Point, diagonals = false): Point[] {
    return (diagonals ? DIRECTIONS_8 : DIRECTIONS_4)
      .map((direction) => add(point, direction))
      .filter((next) => this.has(next));
  }

  *entries(): Generator<[point: Point, value: T]> {
    for (const [y, row] of this.rows.entries()) {
      for (const [x, value] of row.entries()) yield [[x, y], value];
    }
  }

  find(predicate: (value: T, point: Point) => boolean): Point | undefined {
    for (const [point, value] of this.entries()) if (predicate(value, point)) return point;
    return undefined;
  }

  findAll(predicate: (value: T, point: Point) => boolean): Point[] {
    const found: Point[] = [];
    for (const [point, value] of this.entries()) if (predicate(value, point)) found.push(point);
    return found;
  }

  clone(): Grid<T> {
    return new Grid(this.rows.map((row) => [...row]));
  }

  map<U>(fn: (value: T, point: Point) => U): Grid<U> {
    return new Grid(this.rows.map((row, y) => row.map((value, x) => fn(value, [x, y]))));
  }

  toString(cell: (value: T) => string = String): string {
    return this.rows.map((row) => row.map(cell).join("")).join("\n");
  }
}
