import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { classifyStatus, type RawCommandResult } from "../src/core/gitnexus/classify.js";

/** 用合理默认值构造 RawCommandResult，避免每条用例都重写一遍 */
function raw(overrides: Partial<RawCommandResult> = {}): RawCommandResult {
  return {
    exitCode: 0,
    stdout: "",
    stderr: "",
    timedOut: false,
    durationMs: 0,
    ...overrides,
  };
}

describe("classifyStatus", () => {
  it("超时优先于退出码 / 文本特征", () => {
    const r = classifyStatus(raw({ timedOut: true, exitCode: null, stderr: "stale" }));
    assert.equal(r.kind, "timeout");
  });

  it("exit 127 归类为 command_failed", () => {
    const r = classifyStatus(raw({ exitCode: 127, stderr: "command not found" }));
    assert.equal(r.kind, "command_failed");
  });

  it("'cannot find module' 也是 command_failed（即使 exit 不是 127）", () => {
    const r = classifyStatus(raw({ exitCode: 1, stderr: "Cannot find module 'gitnexus'" }));
    assert.equal(r.kind, "command_failed");
  });

  it("exit 0 + 'stale' 归类为 stale", () => {
    const r = classifyStatus(raw({ stdout: "Index is STALE — please re-analyze." }));
    assert.equal(r.kind, "stale");
  });

  it("exit 0 + 'out-of-date' 也归类为 stale", () => {
    const r = classifyStatus(raw({ stdout: "graph is out-of-date" }));
    assert.equal(r.kind, "stale");
  });

  it("exit 0 + 'not-indexed' 归类为 not_indexed", () => {
    const r = classifyStatus(raw({ stdout: "repo is not-indexed" }));
    assert.equal(r.kind, "not_indexed");
  });

  it("exit 0 + 'no index' 归类为 not_indexed", () => {
    const r = classifyStatus(raw({ stdout: "no index for this repo" }));
    assert.equal(r.kind, "not_indexed");
  });

  it("exit 0 + 干净输出归类为 ready", () => {
    const r = classifyStatus(raw({ stdout: "All good. Index up to date." }));
    assert.equal(r.kind, "ready");
  });

  it("非零 exit + 'no index' 归类为 not_indexed", () => {
    const r = classifyStatus(raw({ exitCode: 1, stderr: "Error: no index found" }));
    assert.equal(r.kind, "not_indexed");
  });

  it("非零 exit + 调研日志里那条 destructure 报错 归类为 not_indexed", () => {
    const r = classifyStatus(
      raw({
        exitCode: 1,
        stderr: "TypeError: Cannot destructure property 'package' of 'node.target' as it is null.",
      }),
    );
    assert.equal(r.kind, "not_indexed");
  });

  it("非零 exit + 未识别错误兜底为 command_failed", () => {
    const r = classifyStatus(raw({ exitCode: 2, stderr: "unexpected: weird internal failure" }));
    assert.equal(r.kind, "command_failed");
  });

  it("分类结果带 stdout / stderr / exitCode 用于诊断", () => {
    const r = classifyStatus(raw({ exitCode: 0, stdout: "ok", stderr: "warn" }));
    assert.equal(r.stdout, "ok");
    assert.equal(r.stderr, "warn");
    assert.equal(r.exitCode, 0);
  });
});
