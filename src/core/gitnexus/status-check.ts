import type { GitNexusStatus } from "../schema/gitnexus-status.js";
import { classifyStatus } from "./classify.js";
import { runCommand } from "./run.js";

export interface GitNexusStatusOptions {
  repoPath: string;
  command?: string;
  timeoutMs?: number;
}

export async function checkGitNexusStatus(opts: GitNexusStatusOptions): Promise<GitNexusStatus> {
  const command = opts.command ?? "npx --yes gitnexus status";
  const timeoutMs = opts.timeoutMs ?? 30_000;
  const raw = await runCommand(command, opts.repoPath, timeoutMs);
  return classifyStatus(raw);
}
