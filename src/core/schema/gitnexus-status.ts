import { z } from "zod";

/**
 * 实现指引要求的五状态分型，对齐 docs/architecture "GitNexus 预检与状态分型"。
 */
export const GitNexusStatusKindSchema = z.enum([
  "ready",
  "stale",
  "not_indexed",
  "command_failed",
  "timeout",
]);
export type GitNexusStatusKind = z.infer<typeof GitNexusStatusKindSchema>;

export const GitNexusStatusSchema = z.object({
  kind: GitNexusStatusKindSchema,
  message: z.string(),
  // 原始 stdout / stderr，用于诊断
  stdout: z.string().optional(),
  stderr: z.string().optional(),
  exitCode: z.number().int().nullable().optional(),
  durationMs: z.number().int().nonnegative().optional(),
});
export type GitNexusStatus = z.infer<typeof GitNexusStatusSchema>;
