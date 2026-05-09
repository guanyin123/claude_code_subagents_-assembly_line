#!/usr/bin/env node
import { Command } from "commander";
import { generateCommand } from "./commands/generate.js";
import { gitnexusAnalyzeCommand } from "./commands/gitnexus-analyze.js";
import { gitnexusStatusCommand } from "./commands/gitnexus-status.js";
import { previewCommand } from "./commands/preview.js";

const program = new Command();
program
  .name("ccsa")
  .description("Claude Code Subagents Assembly Line — V0.1 CLI Core")
  .version("0.1.0");

program.addCommand(generateCommand());
program.addCommand(previewCommand());

const gitnexus = new Command("gitnexus").description("GitNexus integration commands");
gitnexus.addCommand(gitnexusStatusCommand());
gitnexus.addCommand(gitnexusAnalyzeCommand());
program.addCommand(gitnexus);

program.parseAsync(process.argv).catch((err) => {
  process.stderr.write(`\nfatal: ${err instanceof Error ? err.stack ?? err.message : String(err)}\n`);
  process.exit(1);
});
