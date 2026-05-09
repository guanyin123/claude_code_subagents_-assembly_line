import { promises as fs } from "node:fs";
import path from "node:path";
import type { AppConfig } from "../schema/app-config.js";
import type {
  GenerateReceipt,
  PlannedArtifact,
  PreviewEntry,
  WriteResult,
} from "../schema/generated-artifacts.js";
import { mergeBlock } from "./merge-root-docs.js";

/**
 * 把 preview 阶段已判定的产物落到磁盘。每个产物的去向已由 `buildPreview`
 * 决定，本阶段直接信任。
 *
 * 函数不会因单个文件失败而抛错 —— 失败会被记录到 receipt，用户能看到完整全貌。
 */
export async function writeArtifacts(
  config: AppConfig,
  artifacts: PlannedArtifact[],
  preview: PreviewEntry[],
): Promise<GenerateReceipt> {
  const repo = config.project.repoPath;
  const markers = {
    start: config.guardrails.rootDocs.blockStart,
    end: config.guardrails.rootDocs.blockEnd,
  };
  const previewByPath = new Map(preview.map((p) => [p.relPath, p]));
  const results: WriteResult[] = [];

  for (const a of artifacts) {
    const decision = previewByPath.get(a.relPath);
    if (!decision) {
      results.push({ relPath: a.relPath, ok: false, disposition: "skip", error: "缺失对应的 preview 记录" });
      continue;
    }
    if (decision.disposition === "skip") {
      results.push({ relPath: a.relPath, ok: true, disposition: "skip", error: decision.reason });
      continue;
    }

    const abs = path.join(repo, a.relPath);
    try {
      await fs.mkdir(path.dirname(abs), { recursive: true });
      if (a.mergeMode === "block-injection") {
        const existing = await readIfExists(abs);
        const merged = mergeBlock(existing, a.content, markers, { docTitle: deriveTitle(a.relPath) });
        if (!merged.ok) {
          results.push({
            relPath: a.relPath,
            ok: false,
            disposition: decision.disposition,
            error: `块合并被拒：${merged.reason}`,
          });
          continue;
        }
        await fs.writeFile(abs, merged.nextContent, "utf8");
        results.push({ relPath: a.relPath, ok: true, disposition: decision.disposition });
      } else {
        await fs.writeFile(abs, a.content, "utf8");
        results.push({ relPath: a.relPath, ok: true, disposition: decision.disposition });
      }
    } catch (err) {
      results.push({
        relPath: a.relPath,
        ok: false,
        disposition: decision.disposition,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const written = results.filter((r) => r.ok && r.disposition !== "skip").length;
  const skipped = results.filter((r) => r.disposition === "skip").length;
  const failed = results.filter((r) => !r.ok).length;

  return {
    repoPath: repo,
    totalPlanned: artifacts.length,
    written,
    skipped,
    failed,
    results,
  };
}

async function readIfExists(p: string): Promise<string | null> {
  try {
    return await fs.readFile(p, "utf8");
  } catch {
    return null;
  }
}

function deriveTitle(relPath: string): string {
  if (relPath === "AGENTS.md") return "Agents";
  if (relPath === "CLAUDE.md") return "Claude Code";
  return relPath;
}
