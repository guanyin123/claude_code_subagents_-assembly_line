import type { AppConfig } from "../schema/app-config.js";
import type { GenerateReceipt, PreviewEntry, PlannedArtifact } from "../schema/generated-artifacts.js";
import type { GitNexusStatus } from "../schema/gitnexus-status.js";
import { checkRepo, checkOutput } from "../discovery/index.js";
import { checkGitNexusStatus } from "../gitnexus/index.js";
import { renderAll } from "../templates/index.js";
import { buildPreview, writeArtifacts } from "../writers/index.js";

export interface GenerateOptions {
  dryRun?: boolean;
  force?: boolean;
  // GitNexus 未就绪时允许只生成基础模板
  allowBaseModeWhenNotReady?: boolean;
  // 完全跳过 GitNexus 预检（例如离线 / 与代码图无关的测试）
  skipGitNexus?: boolean;
}

export type PipelineGate =
  | { ok: true }
  | { ok: false; reason: string };

export interface GenerateRunResult {
  config: AppConfig;
  gitnexus?: GitNexusStatus;
  artifacts: PlannedArtifact[];
  preview: PreviewEntry[];
  receipt?: GenerateReceipt;
  gate: PipelineGate;
}

/**
 * 跑完整流水线：discovery → gitnexus 预检 → render → preview → write。
 * 当 `dryRun` 为 true 时跳过 write 阶段，`receipt` 为 undefined。
 */
export async function runGenerate(config: AppConfig, options: GenerateOptions = {}): Promise<GenerateRunResult> {
  // 1. discovery
  const repo = await checkRepo(config.project.repoPath);
  if (!repo.ok) {
    return emptyResult(config, { ok: false, reason: `repo 检查失败：${repo.reason}` });
  }
  const output = await checkOutput(repo.repoPath, config.project.outputDir);
  if (!output.writable) {
    return emptyResult(config, {
      ok: false,
      reason: `输出目录不可写：${output.outputDir}${output.reason ? " — " + output.reason : ""}`,
    });
  }

  // 2. gitnexus 预检（是否阻断由 config + options 共同决定）
  let gitnexus: GitNexusStatus | undefined;
  if (!options.skipGitNexus && config.guardrails.gitnexus.required) {
    gitnexus = await checkGitNexusStatus({
      repoPath: repo.repoPath,
      command: config.guardrails.gitnexus.statusCommand,
      timeoutMs: config.guardrails.gitnexus.timeoutMs,
    });
    if (gitnexus.kind !== "ready") {
      const allowBase =
        options.allowBaseModeWhenNotReady ?? config.guardrails.gitnexus.allowBaseModeWhenNotReady;
      if (!allowBase) {
        return emptyResult(
          config,
          { ok: false, reason: `gitnexus 预检阻断：${gitnexus.kind} — ${gitnexus.message}` },
          gitnexus,
        );
      }
    }
  }

  // 3. 渲染
  const { artifacts } = await renderAll(config);

  // 4. 预览
  const preview = await buildPreview(config, artifacts, { force: options.force });

  // 5. 写入（除非 dry-run）
  if (options.dryRun) {
    return { config, gitnexus, artifacts, preview, gate: { ok: true } };
  }
  const receipt = await writeArtifacts(config, artifacts, preview);
  return { config, gitnexus, artifacts, preview, receipt, gate: { ok: true } };
}

function emptyResult(
  config: AppConfig,
  gate: PipelineGate,
  gitnexus?: GitNexusStatus,
): GenerateRunResult {
  return { config, gitnexus, artifacts: [], preview: [], gate };
}
