import pc from "picocolors";
import type { GenerateReceipt, PreviewEntry } from "../core/schema/generated-artifacts.js";
import type { GitNexusStatus } from "../core/schema/gitnexus-status.js";

export function formatPreview(preview: PreviewEntry[]): string {
  if (preview.length === 0) return pc.gray("(no artifacts planned)");
  const lines: string[] = [];
  for (const e of preview) {
    const tag = formatDispositionTag(e.disposition);
    const line = `  ${tag} ${e.relPath}${e.reason ? pc.gray("  — " + e.reason) : ""}`;
    lines.push(line);
  }
  return lines.join("\n");
}

export function formatReceipt(receipt: GenerateReceipt): string {
  const lines: string[] = [];
  lines.push(
    `${pc.bold("written")}: ${receipt.written}   ${pc.bold("skipped")}: ${receipt.skipped}   ${pc.bold("failed")}: ${receipt.failed}   (planned ${receipt.totalPlanned})`,
  );
  for (const r of receipt.results) {
    const ok = r.ok ? pc.green("ok ") : pc.red("err");
    const tag = formatDispositionTag(r.disposition);
    const tail = r.error ? pc.gray("  — " + r.error) : "";
    lines.push(`  ${ok} ${tag} ${r.relPath}${tail}`);
  }
  return lines.join("\n");
}

export function formatGitNexus(s: GitNexusStatus): string {
  const head = formatGitNexusKind(s.kind);
  const tail = pc.gray(`(${s.durationMs ?? 0}ms, exit=${s.exitCode ?? "?"})`);
  return `${head} ${s.message} ${tail}`;
}

function formatDispositionTag(d: PreviewEntry["disposition"]): string {
  switch (d) {
    case "new":
      return pc.green("[new]         ");
    case "overwrite":
      return pc.yellow("[overwrite]   ");
    case "skip":
      return pc.gray("[skip]        ");
    case "block-create":
      return pc.green("[block-new]   ");
    case "block-update":
      return pc.cyan("[block-update]");
  }
}

function formatGitNexusKind(k: GitNexusStatus["kind"]): string {
  switch (k) {
    case "ready":
      return pc.green("[ready]      ");
    case "stale":
      return pc.yellow("[stale]      ");
    case "not_indexed":
      return pc.yellow("[not-indexed]");
    case "command_failed":
      return pc.red("[failed]     ");
    case "timeout":
      return pc.red("[timeout]    ");
  }
}
