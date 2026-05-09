# Claude Code Subagents Assembly Line｜技术栈与开发方案

- 日期：2026-05-08
- 状态：已锁定，供开发执行
- 对应 Multica：MUL-119

## 1. 已确认的产品边界

1. 开发路径采用 **方案 A**：
   - `V0.1 CLI Core -> V0.2 Electron Thin Shell -> V1.0 Dual Entry`
2. 首版需要支持 **自动写入 `AGENTS.md/CLAUDE.md`**。
3. GitNexus 首版仍以 **预检闸门** 为主，但后续允许提供 **一键 `analyze`** 能力。
4. 当前阶段不直接做“自动理解任意项目业务并高质量定制 prompt”的智能化增强。

## 2. 技术栈决定

## 2.1 V0.1 CLI Core（现在就做）
- **Runtime**：Node.js 20+
- **Language**：TypeScript 5
- **Package manager**：npm
- **CLI entry**：Commander
- **Schema / config validation**：Zod
- **Template engine**：Handlebars
- **Filesystem**：Node `fs/promises`
- **Path handling**：Node `path`
- **Process execution**：Node `child_process` / `execa` 二选一，优先 `execa`
- **Diff / preview 表达**：先做文本清单级 preview（新增 / 覆盖 / 跳过），不在首版引入复杂 GUI diff

### 为什么这样选
- 当前仓库还很轻，先选安装和维护成本最低的一套。
- Node + TypeScript 最适合处理：本地路径、模板渲染、子进程预检、文件写入。
- npm 零额外心智负担，适合 Claude Code 快速落地。
- Zod 能同时解决输入校验、配置约束、后续 GUI 表单模型复用问题。
- Handlebars 足够表达 Markdown 模板，复杂度低于引入完整 AST 方案。

## 2.2 V0.2 Electron Thin Shell（CLI 稳定后再做）
- **Desktop shell**：Electron
- **UI framework**：React + Vite
- **Renderer language**：TypeScript
- **Bridge**：Electron preload + IPC

### 为什么不是现在做
- GUI 不是当前主要风险。
- 若 schema / render / preview / write 没稳定，先做 GUI 只会放大返工。

## 3. 代码结构方案

```text
src/
  core/
    schema/
      app-config.ts
      generated-artifacts.ts
    discovery/
      repo-check.ts
      output-check.ts
    gitnexus/
      status-check.ts
      analyze-run.ts
      classify.ts
    templates/
      manifest.ts
      render.ts
      variables.ts
    writers/
      preview.ts
      write.ts
      merge-root-docs.ts
    pipeline/
      generate.ts
  cli/
    index.ts
    commands/
      generate.ts
      gitnexus-status.ts
      gitnexus-analyze.ts
templates/
  default-rd/
    agents/
    root-docs/
docs/
  architecture/
  plans/
progress.md
CLAUDE-CODE-IMPLEMENTATION-BRIEF.md
```

## 4. 首版开发方案

### 阶段 A：先把 schema 与模板边界定死
目标：后面的渲染、写入、GUI 都围绕同一份模型走。

必须产出：
- `AppConfig` schema
- 模板变量表
- 生成物 manifest 结构
- `AGENTS.md/CLAUDE.md` 写入策略

### 阶段 B：完成 GitNexus 预检与状态分型
至少区分：
- `ready`
- `stale`
- `not_indexed`
- `command_failed`
- `timeout`

首版策略：
- 预检先执行 `npx gitnexus status`
- 若失败，不静默吞掉，必须带分类原因
- 一键 `analyze` 先在 CLI 提供命令入口，GUI 后面再接

### 阶段 C：完成 render / preview / write 核心闭环
必须支持：
- 根据输入渲染 `.claude/agents/*.md`
- 生成 `.claude/agents/README.md`
- 自动写入 / 更新 `AGENTS.md` 或 `CLAUDE.md`
- 生成前输出新增 / 覆盖 / 跳过清单
- 写入后输出成功 / 失败回执

### 阶段 D：完成给人用的 CLI
最少命令建议：
- `generate`
- `gitnexus status`
- `gitnexus analyze`
- 可选：`preview --dry-run`

## 5. AGENTS.md / CLAUDE.md 写入策略

不是粗暴覆盖，而是：

1. 目标文件不存在：
   - 按模板直接创建
2. 目标文件存在：
   - 优先采用 **可识别区块注入**
   - 例如：
     - `<!-- subagents-assembly-line:start -->`
     - `<!-- subagents-assembly-line:end -->`
3. 若已有旧区块：
   - 只更新区块内容
4. 若文件存在但无法安全注入：
   - 中止自动改写，给出人工处理提示

原则：
- 不静默破坏用户已有规范
- 不做全文件覆盖
- 让生成行为可预期、可重复

## 6. progress.md 维护规则

`progress.md` 是当前项目的开发进度真相源。

每次开发完成后都要更新：
- 当前阶段
- 已完成事项
- 正在进行事项
- 下一步
- 阻塞项
- 关键决策

更新原则：
- 短句
- 可续接
- 任何人重新打开项目都能知道开发到哪

## 7. 当前明确不做

首版不做：
- 多模板市场
- 云同步 / 账号体系
- 自动深度理解任意业务并写高质量角色 prompt
- 复杂 GUI diff
- 跨平台兼容优化

## 8. 当前建议执行顺序

1. schema + root-doc 注入策略
2. GitNexus 预检与 analyze 入口
3. render / preview / write CLI 闭环
4. 实际跑通 1 个项目样例
5. 再做 Electron GUI 薄壳

## 9. 开发完成前的暂停点

当前 Orchestrator 不继续让 Builder 直接实现。
后续由用户自行让 Claude Code 根据：
- 本文档
- `progress.md`
- `CLAUDE-CODE-IMPLEMENTATION-BRIEF.md`

独立完成开发。

开发完成后，再回到 Multica 继续推进验收与后续阶段。