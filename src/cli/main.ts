import { spawn } from "node:child_process";
import { AocError } from "../aoc/client.ts";
import { HELP, parseCli } from "./args.ts";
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

  // Commands are loaded on demand: `solve` should not pay for the HTML parser that `new` needs.
  const services = createServices();
  switch (command) {
    case "new":
      return (await import("./commands/new.ts")).newDay(services, positionals, flags);
    case "download":
      return (await import("./commands/fetch.ts")).download(services, positionals, flags);
    case "read":
      return (await import("./commands/read.ts")).read(services, positionals, flags);
    case "examples":
      return (await import("./commands/examples.ts")).examples(services, positionals, flags);
    case "solve":
      return (await import("./commands/solve.ts")).solve(services, positionals, flags, {
        submit: Boolean(flags.submit),
      });
    case "submit":
      return (await import("./commands/solve.ts")).solve(services, positionals, flags, { submit: true });
    case "all":
      return (await import("./commands/all.ts")).all(services);
    case "bench":
      return (await import("./commands/bench.ts")).bench(services, positionals, flags);
    case "test":
      return (await import("./commands/test.ts")).test(services, positionals, flags);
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
