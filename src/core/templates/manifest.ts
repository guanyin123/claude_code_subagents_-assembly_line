import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const AgentSpecSchema = z.object({
  key: z.string().min(1),
  fileTemplate: z.string().min(1),
  outputName: z.string().min(1),
  defaults: z
    .object({
      description: z.string(),
      tools: z.array(z.string()).default([]),
      // 模板包推荐的 model；CLI 没显式传 --model 时它生效
      model: z.string().optional(),
    })
    .default({ description: "", tools: [] }),
});
export type TemplateAgentSpec = z.infer<typeof AgentSpecSchema>;

const RootDocSchema = z.object({
  docName: z.enum(["AGENTS.md", "CLAUDE.md"]),
  fileTemplate: z.string().min(1),
});
export type TemplateRootDoc = z.infer<typeof RootDocSchema>;

const TemplateManifestSchema = z.object({
  key: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  agents: z.array(AgentSpecSchema).min(1),
  agentsReadme: z.object({
    fileTemplate: z.string().min(1),
    outputName: z.string().min(1),
  }),
  rootDocs: z.array(RootDocSchema).default([]),
});
export type TemplateManifest = z.infer<typeof TemplateManifestSchema>;

/**
 * 解析模板目录。我们从当前模块所在目录向上查找 `templates/<key>/manifest.json`，
 * 这样无论是从源码（src/...）还是编译产物（dist/...）调用都能找到根目录下的
 * `templates/`。
 */
export async function loadTemplateManifest(templateKey: string, overrideRoot?: string): Promise<{
  manifest: TemplateManifest;
  packageRoot: string;
}> {
  const root = overrideRoot ?? (await findTemplatesRoot(templateKey));
  const packageRoot = path.join(root, templateKey);
  const manifestPath = path.join(packageRoot, "manifest.json");
  const raw = await fs.readFile(manifestPath, "utf8");
  const json = JSON.parse(raw);
  const manifest = TemplateManifestSchema.parse(json);
  return { manifest, packageRoot };
}

/**
 * 从当前模块向上查找 `templates/<templateKey>/manifest.json`。
 * 必须命中具体的 manifest 文件，避免把编译产物自带的 `dist/core/templates/`
 * 误识别为源码下的 `templates/` 模板包。
 */
async function findTemplatesRoot(templateKey: string): Promise<string> {
  const here = path.dirname(fileURLToPath(import.meta.url));
  let cursor = here;
  for (let i = 0; i < 12; i++) {
    const candidate = path.join(cursor, "templates");
    const probe = path.join(candidate, templateKey, "manifest.json");
    try {
      await fs.access(probe);
      return candidate;
    } catch {
      // 没找到就继续往上一层
    }
    const parent = path.dirname(cursor);
    if (parent === cursor) break;
    cursor = parent;
  }
  throw new Error(
    `从 ${here} 出发未能找到 templates/${templateKey}/manifest.json`,
  );
}
