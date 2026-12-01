import type { Services } from "../../aoc/sync.ts";
import { loadPuzzle } from "../../aoc/sync.ts";
import type { Flags } from "../args.ts";
import { resolveDay } from "../days.ts";
import { dim, UserError } from "../ui.ts";

export async function read(services: Services, positionals: string[], flags: Flags): Promise<void> {
  const day = resolveDay(services.config, positionals[0], "current");
  const puzzle = await loadPuzzle(services, day, { refresh: Boolean(flags.refresh) });
  if (!puzzle.markdown) throw new UserError(`The page of day ${day} has no puzzle text.`);
  console.log(puzzle.markdown);
  if (puzzle.visibleParts < 2) {
    console.log(
      dim(
        "\nPart two shows up once part one is accepted. If you submitted on the website, run `pnpm aoc read --refresh`.",
      ),
    );
  }
}
