import { Command } from "commander";
import path from "node:path";
import { checkGitNexusStatus } from "../../core/gitnexus/index.js";
import { formatGitNexus } from "../format.js";

export function gitnexusStatusCommand(): Command {
  const cmd = new Command("status");
  cmd
    .description("Run gitnexus status against a repo and classify the result")
    .requiredOption("--repo <path>", "absolute path to the target repository")
    .option("--command <line>", "override status command", "npx --yes gitnexus status")
    .option("--timeout-ms <ms>", "timeout in milliseconds", "30000")
    .action(async (raw) => {
      const repo = path.resolve(raw.repo);
      const status = await checkGitNexusStatus({
        repoPath: repo,
        command: raw.command,
        timeoutMs: Number.parseInt(raw.timeoutMs, 10),
      });
      process.stdout.write(`${formatGitNexus(status)}\n`);
      if (status.kind !== "ready") process.exitCode = 1;
    });
  return cmd;
}
