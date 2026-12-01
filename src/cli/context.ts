import { AocClient } from "../aoc/client.ts";
import { loadConfig, loadDotEnv } from "../aoc/config.ts";
import { statePath } from "../aoc/paths.ts";
import { StateStore } from "../aoc/state.ts";
import type { Services } from "../aoc/sync.ts";

export function createServices(): Services {
  loadDotEnv();
  const config = loadConfig();
  return { config, client: new AocClient(config), state: new StateStore(statePath(config)) };
}
