/**
 * AGENTS.md / CLAUDE.md 的块注入工具。
 *
 * 策略刻意保守：
 *   - 文件不存在：连同标题一起新建，并写入块。
 *   - 文件存在且恰好有一对良好的 marker：仅替换 marker 之间的内容。
 *   - 其它情况：拒绝改写，提示人工处理。
 *
 * 永远不重写 marker 之外的内容；永远不容忍不匹配 / 嵌套 / 重复的 marker。
 */

export interface BlockMarkers {
  start: string;
  end: string;
}

export type MergeOutcome =
  | { ok: true; mode: "create"; nextContent: string }
  | { ok: true; mode: "update"; nextContent: string }
  | { ok: true; mode: "noop"; nextContent: string }
  | { ok: false; reason: "duplicate-markers" | "unbalanced-markers" | "marker-order"; existing: string };

/**
 * 给定根文档当前内容（不存在则传 null）以及要写入两个 marker 之间的块片段，
 * 计算文件应有的最终内容。
 */
export function mergeBlock(
  existing: string | null,
  blockBody: string,
  markers: BlockMarkers,
  options: { docTitle?: string } = {},
): MergeOutcome {
  const fragment = `${markers.start}\n${ensureTrailingNewline(blockBody)}${markers.end}\n`;

  if (existing === null) {
    const header = options.docTitle ? `# ${options.docTitle}\n\n` : "";
    return { ok: true, mode: "create", nextContent: header + fragment };
  }

  const startCount = countOccurrences(existing, markers.start);
  const endCount = countOccurrences(existing, markers.end);

  if (startCount === 0 && endCount === 0) {
    // 文件存在但还没有任何 marker —— 追加一个块。文件已存在所以记为 update。
    const sep = existing.length === 0 || existing.endsWith("\n\n") ? "" : existing.endsWith("\n") ? "\n" : "\n\n";
    const next = existing + sep + fragment;
    if (next === existing) {
      return { ok: true, mode: "noop", nextContent: existing };
    }
    return { ok: true, mode: "update", nextContent: next };
  }

  if (startCount !== 1 || endCount !== 1) {
    return { ok: false, reason: "duplicate-markers", existing };
  }

  const startIdx = existing.indexOf(markers.start);
  const endIdx = existing.indexOf(markers.end);
  if (endIdx <= startIdx) {
    return { ok: false, reason: "marker-order", existing };
  }

  const before = existing.slice(0, startIdx);
  // 丢弃从 startIdx 起、直到 end marker 所在行末为止的全部内容。
  const afterEndLineEnd = existing.indexOf("\n", endIdx + markers.end.length);
  const after = afterEndLineEnd === -1 ? "" : existing.slice(afterEndLineEnd + 1);

  const next = `${before}${fragment}${after.length > 0 && !after.startsWith("\n") ? "" : ""}${after}`;
  if (next === existing) {
    return { ok: true, mode: "noop", nextContent: existing };
  }
  return { ok: true, mode: "update", nextContent: next };
}

function countOccurrences(haystack: string, needle: string): number {
  if (needle.length === 0) return 0;
  let count = 0;
  let idx = 0;
  while (true) {
    const found = haystack.indexOf(needle, idx);
    if (found === -1) return count;
    count++;
    idx = found + needle.length;
  }
}

function ensureTrailingNewline(s: string): string {
  return s.endsWith("\n") ? s : s + "\n";
}

export function describeMergeFailure(reason: "duplicate-markers" | "unbalanced-markers" | "marker-order"): string {
  switch (reason) {
    case "duplicate-markers":
      return "检测到多组注入 marker —— 拒绝改写，请人工删除重复后再试。";
    case "unbalanced-markers":
      return "start / end marker 不成对 —— 拒绝改写，请人工修正后再试。";
    case "marker-order":
      return "end marker 出现在 start marker 之前 —— 拒绝改写，请人工修正后再试。";
  }
}
