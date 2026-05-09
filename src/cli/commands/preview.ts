import { Command } from "commander";
import { applySharedOptions, executeGenerate, type RawGenerateOptions } from "./generate.js";

/**
 * `ccsa preview` —— 等价于 `generate --dry-run`，但语义清晰、无写盘风险。
 * 不暴露 --force 与 --dry-run，避免和"只看计划"的语义冲突。
 */
export function previewCommand(): Command {
  const cmd = new Command("preview");
  applySharedOptions(cmd).description("仅展示生成计划（绝不落盘）");
  cmd.action(async (raw: RawGenerateOptions) => {
    await executeGenerate(raw, { dryRun: true, force: false });
  });
  return cmd;
}
