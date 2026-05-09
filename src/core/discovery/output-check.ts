import { promises as fs } from "node:fs";
import path from "node:path";
import { constants } from "node:fs";

export type OutputCheck = {
  outputDir: string;
  exists: boolean;
  writable: boolean;
  reason?: string;
};

/**
 * 验证是否能写入 `<repoPath>/.claude/agents/`（或自定义 outputDir）。
 * 目录可能尚未创建 —— 此时我们检查最近的已存在祖先目录的写权限，
 * 以确认届时能够安全 mkdir。
 */
export async function checkOutput(repoPath: string, outputDir?: string): Promise<OutputCheck> {
  const target = outputDir ?? path.join(repoPath, ".claude", "agents");
  const exists = await pathExists(target);
  const probe = exists ? target : await nearestExistingAncestor(target, repoPath);
  let writable = false;
  let reason: string | undefined;
  try {
    await fs.access(probe, constants.W_OK);
    writable = true;
  } catch (err) {
    writable = false;
    reason = err instanceof Error ? err.message : String(err);
  }
  return { outputDir: target, exists, writable, reason };
}

async function pathExists(p: string): Promise<boolean> {
  try {
    await fs.stat(p);
    return true;
  } catch {
    return false;
  }
}

async function nearestExistingAncestor(target: string, fallback: string): Promise<string> {
  let current = path.dirname(target);
  while (current !== path.dirname(current)) {
    if (await pathExists(current)) return current;
    current = path.dirname(current);
  }
  return fallback;
}
