import { Command } from "commander";
import path from "node:path";
import pc from "picocolors";
import { parseAppConfig, type AppConfig } from "../../core/schema/app-config.js";
import { runGenerate } from "../../core/pipeline/index.js";
import { formatGitNexus, formatPreview, formatReceipt } from "../format.js";

/** generate / preview 共用的原始 CLI 选项形状（来自 commander 解析后） */
export interface RawGenerateOptions {
  repo: string;
  name: string;
  prefix: string;
  summary: string;
  kb: string[];
  template: string;
  model: string;
  dryRun?: boolean;
  force?: boolean;
  skipGitnexus?: boolean;
  allowBaseWhenNotReady?: boolean;
  agentsMd?: boolean;
  claudeMd?: boolean;
}

/** 把 commander 的 raw 选项转成 AppConfig（preview 命令复用） */
export function buildConfigFromRaw(raw: RawGenerateOptions): AppConfig {
  const repoAbs = path.resolve(raw.repo);
  return parseAppConfig({
    project: {
      name: raw.name,
      repoPath: repoAbs,
      agentPrefix: normalizePrefix(raw.prefix),
      summary: raw.summary,
      knowledgeBasePaths: (raw.kb ?? []).map((p) => path.resolve(p)),
      defaultModel: raw.model,
    },
    guardrails: {
      rootDocs: {
        writeAgentsMd: raw.agentsMd !== false,
        writeClaudeMd: raw.claudeMd !== false,
      },
      gitnexus: {
        allowBaseModeWhenNotReady: Boolean(raw.allowBaseWhenNotReady),
      },
    },
    template: { key: raw.template },
  });
}

/** 把 generate / preview 的所有共用选项挂到 commander 子命令上 */
export function applySharedOptions(cmd: Command): Command {
  return cmd
    .requiredOption("--repo <path>", "目标仓库的绝对路径")
    .requiredOption("--name <name>", "项目名（写入代理正文）")
    .requiredOption("--prefix <prefix>", "代理文件前缀，如 'myproj-'")
    .requiredOption("--summary <summary>", "项目一句话简介")
    .option("--kb <path...>", "知识库路径（可重复）", [])
    .option("--template <key>", "模板包名", "default-rd")
    .option("--model <model>", "frontmatter 默认 model；不传则使用模板包内每个角色的默认值")
    .option("--skip-gitnexus", "跳过 GitNexus 预检", false)
    .option("--allow-base-when-not-ready", "GitNexus 未就绪时仍生成基础模板", false)
    .option("--no-agents-md", "不动 AGENTS.md")
    .option("--no-claude-md", "不动 CLAUDE.md");
}

/** 跑一次完整流水线并把结果打到 stdout / stderr。dryRun 决定是否写盘 */
export async function executeGenerate(
  raw: RawGenerateOptions,
  opts: { dryRun: boolean; force: boolean },
): Promise<void> {
  const config = buildConfigFromRaw(raw);
  const result = await runGenerate(config, {
    dryRun: opts.dryRun,
    force: opts.force,
    skipGitNexus: Boolean(raw.skipGitnexus),
    allowBaseModeWhenNotReady: Boolean(raw.allowBaseWhenNotReady),
  });

  if (result.gitnexus) {
    process.stdout.write(`gitnexus: ${formatGitNexus(result.gitnexus)}\n`);
  }
  if (!result.gate.ok) {
    process.stderr.write(pc.red(`\n阻断：${result.gate.reason}\n`));
    process.exitCode = 1;
    return;
  }

  process.stdout.write(`\n${pc.bold("计划")} (${result.preview.length} 个产物):\n${formatPreview(result.preview)}\n`);

  if (opts.dryRun) {
    process.stdout.write(pc.gray("\n--dry-run：未写入任何文件。\n"));
    return;
  }
  if (result.receipt) {
    process.stdout.write(`\n${pc.bold("结果")}:\n${formatReceipt(result.receipt)}\n`);
    if (result.receipt.failed > 0) process.exitCode = 1;
  }
}

export function generateCommand(): Command {
  const cmd = new Command("generate");
  applySharedOptions(cmd)
    .description("渲染并写入 Claude Code 子代理到 <repo>/.claude/agents/")
    .option("--dry-run", "只打印计划，不落盘", false)
    .option("--force", "允许覆盖 .claude/agents/ 已有同名文件", false)
    .action(async (raw: RawGenerateOptions) => {
      await executeGenerate(raw, {
        dryRun: Boolean(raw.dryRun),
        force: Boolean(raw.force),
      });
    });
  return cmd;
}

function normalizePrefix(p: string): string {
  // 用户传 'myproj' 或 'myproj-' 都允许；统一以连字符结尾
  if (p.endsWith("-")) return p;
  return `${p}-`;
}
