import { z } from "zod";

/**
 * Layer A：项目上下文 —— 回答"这是哪个项目"。
 */
export const ProjectContextSchema = z.object({
  name: z.string().min(1, "project.name is required"),
  repoPath: z.string().min(1, "project.repoPath is required (absolute path)"),
  outputDir: z.string().min(1).optional(),
  agentPrefix: z
    .string()
    .min(1, "project.agentPrefix is required, e.g. 'myproj-'")
    .regex(/^[a-z0-9][a-z0-9-]*-?$/, "agentPrefix must be lowercase kebab and end with '-' (or no dash)"),
  summary: z.string().min(1, "project.summary (one-liner) is required"),
  knowledgeBasePaths: z.array(z.string()).default([]),
  // 显式传入时会覆盖所有角色的 model；不传则交给模板包 / 角色默认决定
  defaultModel: z.string().optional(),
});
export type ProjectContext = z.infer<typeof ProjectContextSchema>;

/**
 * Layer B：治理参数 —— 回答"这些代理要遵守什么"。
 */
export const GuardrailsSchema = z.object({
  gitnexus: z
    .object({
      required: z.boolean().default(true),
      statusCommand: z.string().default("npx --yes gitnexus status"),
      analyzeCommand: z.string().default("npx --yes gitnexus analyze"),
      // 当状态不是 `ready` 时默认拒绝继续；用户显式开启后才允许只生成基础模板
      allowBaseModeWhenNotReady: z.boolean().default(false),
      timeoutMs: z.number().int().positive().default(30_000),
    })
    .default({}),
  rootDocs: z
    .object({
      // 是否通过注入区块维护对应根文档
      writeAgentsMd: z.boolean().default(true),
      writeClaudeMd: z.boolean().default(true),
      // 注入区块的标准 marker
      blockStart: z.string().default("<!-- subagents-assembly-line:start -->"),
      blockEnd: z.string().default("<!-- subagents-assembly-line:end -->"),
    })
    .default({}),
});
export type Guardrails = z.infer<typeof GuardrailsSchema>;

/**
 * Layer C：角色覆盖 —— 回答"要生成哪些代理"。
 *
 * V0.1 阶段角色清单由模板包驱动：模板自带默认描述和工具集，AppConfig 仅在
 * 用户显式覆盖时插手。这样用户输入面最小。
 */
export const RoleOverrideSchema = z.object({
  key: z.string().min(1),
  enabled: z.boolean().default(true),
  // 可选：覆盖代理文件 frontmatter 里的 description
  description: z.string().optional(),
  // 可选：覆盖 frontmatter 里的 tools（空数组 = 只读，无工具）
  tools: z.array(z.string()).optional(),
  // 可选：覆盖单个角色的 model
  model: z.string().optional(),
});
export type RoleOverride = z.infer<typeof RoleOverrideSchema>;

export const AppConfigSchema = z.object({
  project: ProjectContextSchema,
  guardrails: GuardrailsSchema.default({}),
  template: z
    .object({
      // which template package under `templates/<key>` to use
      key: z.string().default("default-rd"),
      roleOverrides: z.array(RoleOverrideSchema).default([]),
    })
    .default({}),
});
export type AppConfig = z.infer<typeof AppConfigSchema>;

export function parseAppConfig(input: unknown): AppConfig {
  return AppConfigSchema.parse(input);
}
