/** What a part may return. `undefined` means "not solved yet": the CLI and the tests skip it. */
export type Answer = number | string | bigint;

export interface PartContext {
  /** True while running an example, false for the real puzzle input. Some puzzles use other parameters on the example. */
  isExample: boolean;
}

export type Part<Input> = (input: Input, context: PartContext) => Answer | undefined | Promise<Answer | undefined>;

export interface Example {
  /** File next to solution.ts. Defaults to `example.txt`. Ignored when `input` is set. */
  file?: string | undefined;
  /** Inline input, for tiny examples. */
  input?: string | undefined;
  /** Expected answers. Leave a part out (or `undefined`) until you know the value from the puzzle text. */
  part1?: Answer | undefined;
  part2?: Answer | undefined;
}

export interface DayDefinition<Input> {
  /** Turns the raw text (trailing newlines removed) into whatever the parts need. Called again for every part. */
  parse: (raw: string) => Input;
  part1?: Part<Input>;
  part2?: Part<Input>;
  examples?: Example[];
}

/** Identity function that infers `Input` from `parse`, so `part1` and `part2` are typed for free. */
export function defineDay<Input>(definition: DayDefinition<Input>): DayDefinition<Input> {
  return definition;
}
