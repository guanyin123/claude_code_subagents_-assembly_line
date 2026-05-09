import { promises as fs } from "node:fs";
import path from "node:path";

export type RepoCheck =
  | { ok: true; repoPath: string; isGitRepo: boolean }
  | { ok: false; reason: "not-found" | "not-directory" | "not-absolute"; repoPath: string };

export async function checkRepo(repoPath: string): Promise<RepoCheck> {
  if (!path.isAbsolute(repoPath)) {
    return { ok: false, reason: "not-absolute", repoPath };
  }
  let stat;
  try {
    stat = await fs.stat(repoPath);
  } catch {
    return { ok: false, reason: "not-found", repoPath };
  }
  if (!stat.isDirectory()) {
    return { ok: false, reason: "not-directory", repoPath };
  }
  let isGitRepo = false;
  try {
    const gitStat = await fs.stat(path.join(repoPath, ".git"));
    isGitRepo = gitStat.isDirectory() || gitStat.isFile(); // 在 worktree 中 .git 可能是文件
  } catch {
    isGitRepo = false;
  }
  return { ok: true, repoPath, isGitRepo };
}
