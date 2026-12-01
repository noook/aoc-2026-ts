import { spawn } from "node:child_process";
import { AocError } from "../aoc/client.ts";
import { HELP, parseCli } from "./args.ts";
import { all } from "./commands/all.ts";
import { bench } from "./commands/bench.ts";
import { download } from "./commands/fetch.ts";
import { examples } from "./commands/examples.ts";
import { newDay } from "./commands/new.ts";
import { read } from "./commands/read.ts";
import { solve } from "./commands/solve.ts";
import { test } from "./commands/test.ts";
import { createServices } from "./context.ts";
import { FAIL, UserError } from "./ui.ts";

async function main(argv: string[]): Promise<void> {
  const { command, positionals, flags } = parseCli(argv);
  if (!command || flags.help || command === "help") {
    console.log(HELP);
    return;
  }

  // `solve --watch`: node restarts the whole process when any imported file changes.
  if (flags.watch && command === "solve") {
    const rest = argv.filter((argument) => argument !== "--watch");
    const child = spawn(process.execPath, ["--watch", import.meta.filename, ...rest], {
      stdio: "inherit",
    });
    child.on("exit", (code) => process.exit(code ?? 0));
    return;
  }

  const services = createServices();
  switch (command) {
    case "new":
      return newDay(services, positionals, flags);
    case "download":
      return download(services, positionals, flags);
    case "read":
      return read(services, positionals, flags);
    case "examples":
      return examples(services, positionals, flags);
    case "solve":
      return solve(services, positionals, flags, { submit: Boolean(flags.submit) });
    case "submit":
      return solve(services, positionals, flags, { submit: true });
    case "all":
      return all(services);
    case "bench":
      return bench(services, positionals, flags);
    case "test":
      return test(services, positionals, flags);
    default:
      throw new UserError(`Unknown command "${command}". Run \`pnpm aoc --help\`.`);
  }
}

try {
  await main(process.argv.slice(2));
} catch (error) {
  if (error instanceof UserError || error instanceof AocError) {
    console.error(`${FAIL} ${error.message}`);
  } else if (error instanceof TypeError && error.message.startsWith("Unknown option")) {
    console.error(`${FAIL} ${error.message}. Run \`pnpm aoc --help\`.`);
  } else {
    console.error(error);
  }
  process.exitCode = 1;
}
