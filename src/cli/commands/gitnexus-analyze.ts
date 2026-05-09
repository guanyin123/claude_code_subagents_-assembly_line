import { Command } from "commander";
import path from "node:path";
import pc from "picocolors";
import { runGitNexusAnalyze } from "../../core/gitnexus/index.js";

export function gitnexusAnalyzeCommand(): Command {
  const cmd = new Command("analyze");
  cmd
    .description("Run gitnexus analyze against a repo")
    .requiredOption("--repo <path>", "absolute path to the target repository")
    .option("--command <line>", "override analyze command", "npx --yes gitnexus analyze")
    .option("--timeout-ms <ms>", "timeout in milliseconds (default 600000)", "600000")
    .action(async (raw) => {
      const repo = path.resolve(raw.repo);
      const result = await runGitNexusAnalyze({
        repoPath: repo,
        command: raw.command,
        timeoutMs: Number.parseInt(raw.timeoutMs, 10),
      });
      const head = result.ok ? pc.green("[ok]") : pc.red("[failed]");
      process.stdout.write(`${head} gitnexus analyze 用时 ${result.durationMs}ms (exit=${result.exitCode ?? "?"})\n`);
      if (result.stdout) process.stdout.write(result.stdout + (result.stdout.endsWith("\n") ? "" : "\n"));
      if (!result.ok && result.stderr) process.stderr.write(result.stderr + (result.stderr.endsWith("\n") ? "" : "\n"));
      if (!result.ok) process.exitCode = 1;
    });
  return cmd;
}
