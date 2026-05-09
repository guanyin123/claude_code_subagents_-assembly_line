import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mergeBlock, describeMergeFailure } from "../src/core/writers/merge-root-docs.js";

const M = {
  start: "<!-- subagents-assembly-line:start -->",
  end: "<!-- subagents-assembly-line:end -->",
};

describe("mergeBlock", () => {
  it("文件不存在：mode=create，写入 header + 块", () => {
    const r = mergeBlock(null, "BODY", M, { docTitle: "AGENTS" });
    assert.equal(r.ok, true);
    if (!r.ok) return;
    assert.equal(r.mode, "create");
    assert.match(r.nextContent, /^# AGENTS\n\n<!-- subagents-assembly-line:start -->\nBODY\n<!-- subagents-assembly-line:end -->\n$/);
  });

  it("文件不存在 + 没传 docTitle：仅写块（无 header）", () => {
    const r = mergeBlock(null, "BODY", M);
    assert.equal(r.ok, true);
    if (!r.ok) return;
    assert.equal(r.nextContent, `${M.start}\nBODY\n${M.end}\n`);
  });

  it("文件存在但无 marker：追加块，记为 update", () => {
    const existing = "# AGENTS\n\nsome existing notes\n";
    const r = mergeBlock(existing, "BODY", M);
    assert.equal(r.ok, true);
    if (!r.ok) return;
    assert.equal(r.mode, "update");
    assert.ok(r.nextContent.startsWith(existing.trimEnd()));
    assert.ok(r.nextContent.includes(`${M.start}\nBODY\n${M.end}\n`));
  });

  it("文件存在 + 恰好一对 marker：仅替换 marker 之间的内容", () => {
    const existing = `# AGENTS\n\nintro\n\n${M.start}\nOLD BODY\n${M.end}\n\noutro\n`;
    const r = mergeBlock(existing, "NEW BODY", M);
    assert.equal(r.ok, true);
    if (!r.ok) return;
    assert.equal(r.mode, "update");
    assert.ok(r.nextContent.includes("intro"));
    assert.ok(r.nextContent.includes("outro"));
    assert.ok(r.nextContent.includes("NEW BODY"));
    assert.ok(!r.nextContent.includes("OLD BODY"));
  });

  it("替换块时不破坏 marker 之外的文本", () => {
    const before = "# AGENTS\n\nintro line one\nintro line two\n\n";
    const block = `${M.start}\nOLD\n${M.end}\n`;
    const after = "\noutro line one\noutro line two\n";
    const r = mergeBlock(before + block + after, "NEW", M);
    assert.equal(r.ok, true);
    if (!r.ok) return;
    assert.ok(r.nextContent.startsWith(before));
    assert.ok(r.nextContent.endsWith(after));
  });

  it("内容已经一致：mode=noop", () => {
    const body = "BODY";
    const fragment = `${M.start}\n${body}\n${M.end}\n`;
    const existing = `# AGENTS\n\n${fragment}`;
    const r = mergeBlock(existing, body, M);
    assert.equal(r.ok, true);
    if (!r.ok) return;
    // mergeBlock 当前在 "替换路径" 上对相同内容会返回 noop
    assert.equal(r.mode, "noop");
    assert.equal(r.nextContent, existing);
  });

  it("两组完整 marker：拒写并报 duplicate-markers", () => {
    const existing = `${M.start}\nA\n${M.end}\n\n${M.start}\nB\n${M.end}\n`;
    const r = mergeBlock(existing, "NEW", M);
    assert.equal(r.ok, false);
    if (r.ok) return;
    assert.equal(r.reason, "duplicate-markers");
  });

  it("只有 start、没有 end：拒写（按 duplicate-markers 处理，不平衡）", () => {
    const existing = `intro\n${M.start}\nbody without end\n`;
    const r = mergeBlock(existing, "NEW", M);
    assert.equal(r.ok, false);
    if (r.ok) return;
    // 当前实现把 startCount !== 1 || endCount !== 1 都归到 duplicate-markers
    assert.equal(r.reason, "duplicate-markers");
  });

  it("end 出现在 start 之前：拒写并报 marker-order", () => {
    const existing = `intro\n${M.end}\nfoo\n${M.start}\nbar\n`;
    const r = mergeBlock(existing, "NEW", M);
    assert.equal(r.ok, false);
    if (r.ok) return;
    assert.equal(r.reason, "marker-order");
  });

  it("describeMergeFailure 三种 reason 都返回中文提示", () => {
    assert.match(describeMergeFailure("duplicate-markers"), /多组注入 marker/);
    assert.match(describeMergeFailure("unbalanced-markers"), /不成对/);
    assert.match(describeMergeFailure("marker-order"), /end marker 出现在 start marker 之前/);
  });
});
