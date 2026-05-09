import type { AppConfig } from "../schema/app-config.js";
import type { TemplateAgentSpec, TemplateManifest } from "./manifest.js";

export interface AgentRenderInput {
  key: string;
  agentName: string;
  description: string;
  tools: string[];
  toolsJoined: string;
  hasTools: boolean;
  model: string;
}

export interface CommonRenderVariables {
  projectName: string;
  prefix: string;
  summary: string;
  repoPath: string;
  knowledgeBasePaths: string[];
  templateKey: string;
  gitnexusStatusCommand: string;
  gitnexusAnalyzeCommand: string;
  agents: AgentRenderInput[];
}

/**
 * 构建所有模板共用的变量（代理文件、agents README、根文档块都要用到）。
 * 单个代理文件的额外变量由下面的 `buildAgentRenderInput` 产出。
 */
export function buildCommonVariables(config: AppConfig, manifest: TemplateManifest): CommonRenderVariables {
  const overridesByKey = new Map(config.template.roleOverrides.map((o) => [o.key, o]));

  const agents: AgentRenderInput[] = manifest.agents
    .filter((spec) => overridesByKey.get(spec.key)?.enabled !== false)
    .map((spec) => buildAgentRenderInput(spec, config, overridesByKey.get(spec.key)));

  return {
    projectName: config.project.name,
    prefix: config.project.agentPrefix,
    summary: config.project.summary,
    repoPath: config.project.repoPath,
    knowledgeBasePaths: config.project.knowledgeBasePaths,
    templateKey: manifest.key,
    gitnexusStatusCommand: config.guardrails.gitnexus.statusCommand,
    gitnexusAnalyzeCommand: config.guardrails.gitnexus.analyzeCommand,
    agents,
  };
}

export function buildAgentRenderInput(
  spec: TemplateAgentSpec,
  config: AppConfig,
  override: { description?: string; tools?: string[]; model?: string } | undefined,
): AgentRenderInput {
  const description = override?.description ?? spec.defaults.description;
  const tools = override?.tools ?? spec.defaults.tools ?? [];
  // model 取值优先级：单角色 override > CLI 全局 --model > 模板包角色默认 > "inherit"
  const model =
    override?.model ?? config.project.defaultModel ?? spec.defaults.model ?? "inherit";
  const agentName = applyPrefix(spec.outputName, config.project.agentPrefix).replace(/\.md$/, "");
  return {
    key: spec.key,
    agentName,
    description,
    tools,
    toolsJoined: tools.join(", "),
    hasTools: tools.length > 0,
    model,
  };
}

export function applyPrefix(template: string, prefix: string): string {
  return template.replace(/{{\s*prefix\s*}}/g, prefix);
}
