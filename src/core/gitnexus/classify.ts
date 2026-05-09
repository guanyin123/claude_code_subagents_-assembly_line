import type { GitNexusStatus, GitNexusStatusKind } from "../schema/gitnexus-status.js";

export interface RawCommandResult {
  exitCode: number | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
  durationMs: number;
}

/**
 * 对一次 `gitnexus status` 调用做分类。该 CLI 暂未提供结构化契约，所以
 * 我们对人类可读的输出做模式匹配。判定顺序很关键 —— 更具体的检测
 * （timeout、命令找不到）必须先跑。
 */
export function classifyStatus(raw: RawCommandResult): GitNexusStatus {
  const text = `${raw.stdout}\n${raw.stderr}`.toLowerCase();
  const meta = { stdout: raw.stdout, stderr: raw.stderr, exitCode: raw.exitCode, durationMs: raw.durationMs };

  if (raw.timedOut) {
    return {
      kind: "timeout",
      message: "gitnexus status timed out — index may be missing or the command is still bootstrapping.",
      ...meta,
    };
  }
  if (raw.exitCode === 127 || /command not found|cannot find module|enoent/.test(text)) {
    return {
      kind: "command_failed",
      message: "gitnexus CLI was not found or failed to launch.",
      ...meta,
    };
  }

  if (raw.exitCode === 0) {
    if (/\bstale\b|out[- ]of[- ]date|needs (re-?)?analyze/.test(text)) {
      return {
        kind: "stale",
        message: "GitNexus index exists but is stale — run `gitnexus analyze` to refresh.",
        ...meta,
      };
    }
    if (/\bnot[- ]indexed\b|no index|index not found|never analyzed|run analyze first/.test(text)) {
      return {
        kind: "not_indexed",
        message: "GitNexus has no index for this repo — run `gitnexus analyze` to build one.",
        ...meta,
      };
    }
    return {
      kind: "ready",
      message: "GitNexus index is ready.",
      ...meta,
    };
  }

  // 非零、非 127、非超时 —— 大概率是没有索引。
  if (/no index|never analyzed|not[- ]indexed|missing.+index|unable to load/.test(text)) {
    return {
      kind: "not_indexed",
      message: "GitNexus reports no index for this repo — run `gitnexus analyze`.",
      ...meta,
    };
  }
  if (/destructure property 'package' of 'node\.target'/.test(text)) {
    // 调研日志里在没有索引的新仓库上观察到的报错
    return {
      kind: "not_indexed",
      message: "GitNexus could not load an index (likely first-time use) — run `gitnexus analyze`.",
      ...meta,
    };
  }
  return {
    kind: "command_failed" satisfies GitNexusStatusKind,
    message: `gitnexus status exited with code ${raw.exitCode ?? "unknown"}.`,
    ...meta,
  };
}
