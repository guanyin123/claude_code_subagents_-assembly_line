import { promises as fs } from "node:fs";
import path from "node:path";
import type { AppConfig } from "../schema/app-config.js";
import type { PlannedArtifact, PreviewEntry } from "../schema/generated-artifacts.js";
import { mergeBlock } from "./merge-root-docs.js";

/**
 * 在不写盘的前提下，预先判定每个产物落到磁盘后的去向。
 * 结果就是 `--dry-run` 给用户看的那份清单。
 */
export async function buildPreview(
  config: AppConfig,
  artifacts: PlannedArtifact[],
  options: { force?: boolean } = {},
): Promise<PreviewEntry[]> {
  const out: PreviewEntry[] = [];
  const repo = config.project.repoPath;
  const markers = {
    start: config.guardrails.rootDocs.blockStart,
    end: config.guardrails.rootDocs.blockEnd,
  };

  for (const a of artifacts) {
    const abs = path.join(repo, a.relPath);
    const exists = await pathExists(abs);

    if (a.mergeMode === "block-injection") {
      const existing = exists ? await fs.readFile(abs, "utf8") : null;
      const merged = mergeBlock(existing, a.content, markers, { docTitle: deriveTitle(a.relPath) });
      if (!merged.ok) {
        out.push({
          relPath: a.relPath,
          kind: a.kind,
          disposition: "skip",
          reason: `${a.relPath} 无法安全注入（${merged.reason}），需人工处理。`,
        });
        continue;
      }
      if (merged.mode === "create") {
        out.push({ relPath: a.relPath, kind: a.kind, disposition: "block-create" });
      } else if (merged.mode === "update") {
        out.push({ relPath: a.relPath, kind: a.kind, disposition: "block-update" });
      } else {
        out.push({ relPath: a.relPath, kind: a.kind, disposition: "skip", reason: "内容已是最新" });
      }
      continue;
    }

    if (!exists) {
      out.push({ relPath: a.relPath, kind: a.kind, disposition: "new" });
      continue;
    }

    const existing = await fs.readFile(abs, "utf8");
    if (existing === a.content) {
      out.push({ relPath: a.relPath, kind: a.kind, disposition: "skip", reason: "内容完全一致" });
      continue;
    }
    if (options.force) {
      out.push({ relPath: a.relPath, kind: a.kind, disposition: "overwrite" });
    } else {
      out.push({
        relPath: a.relPath,
        kind: a.kind,
        disposition: "skip",
        reason: "文件已存在；加 --force 才会覆盖",
      });
    }
  }
  return out;
}

async function pathExists(p: string): Promise<boolean> {
  try {
    await fs.stat(p);
    return true;
  } catch {
    return false;
  }
}

function deriveTitle(relPath: string): string {
  if (relPath === "AGENTS.md") return "Agents";
  if (relPath === "CLAUDE.md") return "Claude Code";
  return relPath;
}
