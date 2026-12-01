import { PriorityQueue } from "./collections.ts";

export interface ShortestPath<State> {
  cost: number;
  /** States from the start to the goal, both included. */
  path: State[];
}

/**
 * Dijkstra over any state type. `key` turns a state into something comparable by `Map` (a string for objects).
 * Returns `undefined` when no goal is reachable. With every edge cost at 1 this is a breadth-first search.
 */
export function shortestPath<State>(options: {
  start: State;
  isGoal: (state: State) => boolean;
  neighbors: (state: State) => Iterable<{ state: State; cost?: number }>;
  key?: (state: State) => unknown;
}): ShortestPath<State> | undefined {
  const key = options.key ?? ((state: State) => state);
  const best = new Map<unknown, number>([[key(options.start), 0]]);
  const previous = new Map<unknown, State>();
  const queue = new PriorityQueue<{ state: State; cost: number }>((a, b) => a.cost - b.cost);
  queue.push({ state: options.start, cost: 0 });

  for (let current = queue.pop(); current; current = queue.pop()) {
    const currentKey = key(current.state);
    if (current.cost > (best.get(currentKey) ?? Infinity)) continue;
    if (options.isGoal(current.state)) {
      const path = [current.state];
      for (let step = previous.get(currentKey); step !== undefined; step = previous.get(key(step))) path.push(step);
      return { cost: current.cost, path: path.toReversed() };
    }
    for (const next of options.neighbors(current.state)) {
      const cost = current.cost + (next.cost ?? 1);
      const nextKey = key(next.state);
      if (cost < (best.get(nextKey) ?? Infinity)) {
        best.set(nextKey, cost);
        previous.set(nextKey, current.state);
        queue.push({ state: next.state, cost });
      }
    }
  }
  return undefined;
}

/** Everything reachable from `start`, with the number of steps it takes. */
export function reachable<State>(
  start: State,
  neighbors: (state: State) => Iterable<State>,
  key: (state: State) => unknown = (state) => state,
): Map<unknown, { state: State; steps: number }> {
  const seen = new Map<unknown, { state: State; steps: number }>([[key(start), { state: start, steps: 0 }]]);
  let frontier = [start];
  for (let steps = 1; frontier.length > 0; steps++) {
    const next: State[] = [];
    for (const state of frontier) {
      for (const candidate of neighbors(state)) {
        const id = key(candidate);
        if (seen.has(id)) continue;
        seen.set(id, { state: candidate, steps });
        next.push(candidate);
      }
    }
    frontier = next;
  }
  return seen;
}
