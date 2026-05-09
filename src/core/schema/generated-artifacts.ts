import { z } from "zod";

/**
 * 渲染阶段产出的 manifest。每个条目描述流水线打算在目标仓库写入的一个文件，
 * 后续 preview 和 write 都消费它。
 */
export const ArtifactKindSchema = z.enum([
  "agent",         // .claude/agents/<role>.md
  "agents-readme", // .claude/agents/README.md
  "root-doc",      // AGENTS.md / CLAUDE.md（块注入）
]);
export type ArtifactKind = z.infer<typeof ArtifactKindSchema>;

export const PlannedArtifactSchema = z.object({
  kind: ArtifactKindSchema,
  // path relative to repo root
  relPath: z.string(),
  content: z.string(),
  // root-doc 模式：写入器与已有文件的合并方式
  mergeMode: z.enum(["replace", "block-injection", "create-only"]).default("replace"),
});
export type PlannedArtifact = z.infer<typeof PlannedArtifactSchema>;

export const ArtifactDispositionSchema = z.enum(["new", "overwrite", "skip", "block-update", "block-create"]);
export type ArtifactDisposition = z.infer<typeof ArtifactDispositionSchema>;

export const PreviewEntrySchema = z.object({
  relPath: z.string(),
  kind: ArtifactKindSchema,
  disposition: ArtifactDispositionSchema,
  reason: z.string().optional(),
});
export type PreviewEntry = z.infer<typeof PreviewEntrySchema>;

export const WriteResultSchema = z.object({
  relPath: z.string(),
  ok: z.boolean(),
  disposition: ArtifactDispositionSchema,
  error: z.string().optional(),
});
export type WriteResult = z.infer<typeof WriteResultSchema>;

export const GenerateReceiptSchema = z.object({
  repoPath: z.string(),
  totalPlanned: z.number().int().nonnegative(),
  written: z.number().int().nonnegative(),
  skipped: z.number().int().nonnegative(),
  failed: z.number().int().nonnegative(),
  results: z.array(WriteResultSchema),
});
export type GenerateReceipt = z.infer<typeof GenerateReceiptSchema>;
