import { promises as fs } from "node:fs";
import path from "node:path";
import Handlebars from "handlebars";
import type { AppConfig } from "../schema/app-config.js";
import type { PlannedArtifact } from "../schema/generated-artifacts.js";
import { loadTemplateManifest, type TemplateManifest } from "./manifest.js";
import { applyPrefix, buildAgentRenderInput, buildCommonVariables } from "./variables.js";

export interface RenderResult {
  manifest: TemplateManifest;
  packageRoot: string;
  artifacts: PlannedArtifact[];
}

/**
 * 按 config 把所有产物渲染出来。纯函数：除了读取模板文件，不做任何写盘。
 * 返回的 artifacts 喂给 preview 与 writer 两个阶段。
 */
export async function renderAll(config: AppConfig): Promise<RenderResult> {
  const { manifest, packageRoot } = await loadTemplateManifest(config.template.key);
  const common = buildCommonVariables(config, manifest);
  const overridesByKey = new Map(config.template.roleOverrides.map((o) => [o.key, o]));
  const artifacts: PlannedArtifact[] = [];

  // 各角色代理文件
  for (const spec of manifest.agents) {
    if (overridesByKey.get(spec.key)?.enabled === false) continue;
    const tplPath = path.join(packageRoot, spec.fileTemplate);
    const tplSrc = await fs.readFile(tplPath, "utf8");
    const compiled = Handlebars.compile(tplSrc, { noEscape: true });
    const agentVars = buildAgentRenderInput(spec, config, overridesByKey.get(spec.key));
    const content = compiled({ ...common, ...agentVars });
    const outName = applyPrefix(spec.outputName, config.project.agentPrefix);
    artifacts.push({
      kind: "agent",
      relPath: path.posix.join(".claude/agents", outName),
      content: ensureTrailingNewline(content),
      mergeMode: "replace",
    });
  }

  // .claude/agents/README.md
  {
    const tplPath = path.join(packageRoot, manifest.agentsReadme.fileTemplate);
    const tplSrc = await fs.readFile(tplPath, "utf8");
    const compiled = Handlebars.compile(tplSrc, { noEscape: true });
    const content = compiled(common);
    artifacts.push({
      kind: "agents-readme",
      relPath: path.posix.join(".claude/agents", manifest.agentsReadme.outputName),
      content: ensureTrailingNewline(content),
      mergeMode: "replace",
    });
  }

  // 根文档块片段 —— writer 会把它们做成块注入
  for (const rootDoc of manifest.rootDocs) {
    const docName = rootDoc.docName;
    if (docName === "AGENTS.md" && !config.guardrails.rootDocs.writeAgentsMd) continue;
    if (docName === "CLAUDE.md" && !config.guardrails.rootDocs.writeClaudeMd) continue;
    const tplPath = path.join(packageRoot, rootDoc.fileTemplate);
    const tplSrc = await fs.readFile(tplPath, "utf8");
    const compiled = Handlebars.compile(tplSrc, { noEscape: true });
    const content = compiled(common);
    artifacts.push({
      kind: "root-doc",
      relPath: docName,
      content: ensureTrailingNewline(content),
      mergeMode: "block-injection",
    });
  }

  return { manifest, packageRoot, artifacts };
}

function ensureTrailingNewline(s: string): string {
  return s.endsWith("\n") ? s : s + "\n";
}
