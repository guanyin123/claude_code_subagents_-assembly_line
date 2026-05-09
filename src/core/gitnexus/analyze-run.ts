import type { RawCommandResult } from "./classify.js";
import { runCommand } from "./run.js";

export interface GitNexusAnalyzeOptions {
  repoPath: string;
  command?: string;
  timeoutMs?: number;
}

export interface GitNexusAnalyzeResult extends RawCommandResult {
  ok: boolean;
}

/**
 * 执行 `gitnexus analyze`。默认超时给得较宽（10 分钟），因为真实仓库
 * 首次建索引可能需要数分钟。
 */
export async function runGitNexusAnalyze(opts: GitNexusAnalyzeOptions): Promise<GitNexusAnalyzeResult> {
  const command = opts.command ?? "npx --yes gitnexus analyze";
  const timeoutMs = opts.timeoutMs ?? 10 * 60_000;
  const raw = await runCommand(command, opts.repoPath, timeoutMs);
  return { ...raw, ok: raw.exitCode === 0 && !raw.timedOut };
}
