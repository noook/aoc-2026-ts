export function sum(values: Iterable<number>): number {
  let total = 0;
  for (const value of values) total += value;
  return total;
}

export function product(values: Iterable<number>): number {
  let total = 1;
  for (const value of values) total *= value;
  return total;
}

/** `Math.min(...values)` throws past ~100k arguments; this does not. */
export function min(values: Iterable<number>): number {
  let best = Infinity;
  for (const value of values) if (value < best) best = value;
  return best;
}

export function max(values: Iterable<number>): number {
  let best = -Infinity;
  for (const value of values) if (value > best) best = value;
  return best;
}

/** Modulo that follows the sign of the divisor: `mod(-1, 5)` is `4`, where `-1 % 5` is `-1`. */
export function mod(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) [x, y] = [y, x % y];
  return x;
}

export function lcm(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : Math.abs((a / gcd(a, b)) * b);
}

export function lcmAll(values: Iterable<number>): number {
  let result = 1;
  for (const value of values) result = lcm(result, value);
  return result;
}

export function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high);
}

/** Integers from `start` up to but excluding `end` (like a slice). Counts down when `end < start`. */
export function range(start: number, end: number): number[] {
  const step = end >= start ? 1 : -1;
  return Array.from({ length: Math.abs(end - start) }, (_, index) => start + index * step);
}

/** Integers from `start` to `end`, both included. */
export function rangeInclusive(start: number, end: number): number[] {
  return range(start, end + (end >= start ? 1 : -1));
}
