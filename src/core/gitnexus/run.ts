import { execa } from "execa";
import type { RawCommandResult } from "./classify.js";

/**
 * 在指定 cwd 下执行一条命令（来自单字符串），捕获 stdout/stderr 并强制墙钟超时。
 * 永不抛异常 —— 失败也以结构化的 RawCommandResult 返回，便于上层分类。
 */
export async function runCommand(commandLine: string, cwd: string, timeoutMs: number): Promise<RawCommandResult> {
  const [cmd, ...args] = tokenize(commandLine);
  if (!cmd) {
    return {
      exitCode: 127,
      stdout: "",
      stderr: `empty command: '${commandLine}'`,
      timedOut: false,
      durationMs: 0,
    };
  }
  const started = Date.now();
  try {
    const result = await execa(cmd, args, {
      cwd,
      timeout: timeoutMs,
      reject: false,
      all: false,
      stripFinalNewline: false,
    });
    return {
      exitCode: result.exitCode ?? null,
      stdout: result.stdout ?? "",
      stderr: result.stderr ?? "",
      timedOut: result.timedOut === true,
      durationMs: Date.now() - started,
    };
  } catch (err: unknown) {
    const e = err as { exitCode?: number; stdout?: string; stderr?: string; timedOut?: boolean; message?: string; code?: string };
    return {
      exitCode: typeof e.exitCode === "number" ? e.exitCode : 127,
      stdout: e.stdout ?? "",
      stderr: e.stderr ?? e.message ?? String(err),
      timedOut: e.timedOut === true,
      durationMs: Date.now() - started,
    };
  }
}

/**
 * 极简空白切词 —— 足以处理我们驱动的命令（`npx --yes gitnexus status`）。
 * 这里不预期带引号的参数。
 */
function tokenize(line: string): string[] {
  return line.trim().split(/\s+/).filter(Boolean);
}
