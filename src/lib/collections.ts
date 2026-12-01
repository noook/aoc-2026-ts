export function chunk<T>(items: readonly T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let index = 0; index < items.length; index += size) chunks.push(items.slice(index, index + size));
  return chunks;
}

/** Sliding windows: `windows([1, 2, 3], 2)` is `[[1, 2], [2, 3]]`. */
export function windows<T>(items: readonly T[], size: number): T[][] {
  const result: T[][] = [];
  for (let index = 0; index + size <= items.length; index++) result.push(items.slice(index, index + size));
  return result;
}

/** Every unordered pair: `pairs([a, b, c])` is `[a, b], [a, c], [b, c]`. */
export function pairs<T>(items: readonly T[]): [T, T][] {
  const result: [T, T][] = [];
  for (let first = 0; first < items.length; first++) {
    for (let second = first + 1; second < items.length; second++) result.push([items[first]!, items[second]!]);
  }
  return result;
}

export function combinations<T>(items: readonly T[], size: number): T[][] {
  if (size === 0) return [[]];
  const result: T[][] = [];
  items.forEach((item, index) => {
    for (const rest of combinations(items.slice(index + 1), size - 1)) result.push([item, ...rest]);
  });
  return result;
}

export function permutations<T>(items: readonly T[]): T[][] {
  if (items.length <= 1) return [[...items]];
  const result: T[][] = [];
  items.forEach((item, index) => {
    const rest = [...items.slice(0, index), ...items.slice(index + 1)];
    for (const permutation of permutations(rest)) result.push([item, ...permutation]);
  });
  return result;
}

export function transpose<T>(matrix: readonly (readonly T[])[]): T[][] {
  const width = Math.max(0, ...matrix.map((row) => row.length));
  return Array.from({ length: width }, (_, x) => matrix.map((row) => row[x]!));
}

export function count<T>(items: Iterable<T>, predicate: (item: T) => boolean): number {
  let total = 0;
  for (const item of items) if (predicate(item)) total++;
  return total;
}

/** How many times each value appears. */
export function tally<T>(items: Iterable<T>): Map<T, number> {
  const counts = new Map<T, number>();
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1);
  return counts;
}

/** Caches a function of one argument. Use `key` when the argument is not a primitive. */
export function memoize<Arg, Result>(
  fn: (arg: Arg) => Result,
  key: (arg: Arg) => unknown = (arg) => arg,
): (arg: Arg) => Result {
  const cache = new Map<unknown, Result>();
  return (arg) => {
    const id = key(arg);
    if (cache.has(id)) return cache.get(id)!;
    const result = fn(arg);
    cache.set(id, result);
    return result;
  };
}

/** Binary min-heap. `compare` follows `Array.prototype.sort`: negative when `a` comes out first. */
export class PriorityQueue<T> {
  readonly #items: T[] = [];
  readonly #compare: (a: T, b: T) => number;

  constructor(compare: (a: T, b: T) => number) {
    this.#compare = compare;
  }

  get size(): number {
    return this.#items.length;
  }

  push(item: T): void {
    const items = this.#items;
    items.push(item);
    let child = items.length - 1;
    while (child > 0) {
      const parent = (child - 1) >> 1;
      if (this.#compare(items[child]!, items[parent]!) >= 0) break;
      [items[child], items[parent]] = [items[parent]!, items[child]!];
      child = parent;
    }
  }

  pop(): T | undefined {
    const items = this.#items;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0 && last !== undefined) {
      items[0] = last;
      let parent = 0;
      for (;;) {
        const left = parent * 2 + 1;
        const right = left + 1;
        let best = parent;
        if (left < items.length && this.#compare(items[left]!, items[best]!) < 0) best = left;
        if (right < items.length && this.#compare(items[right]!, items[best]!) < 0) best = right;
        if (best === parent) break;
        [items[parent], items[best]] = [items[best]!, items[parent]!];
        parent = best;
      }
    }
    return top;
  }
}
