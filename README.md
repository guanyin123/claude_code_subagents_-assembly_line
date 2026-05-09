# Claude Code Subagents Assembly Line

一个 CLI 生成器，用于在目标项目里快速搭起一整套 Claude Code `.claude/agents/` 子代理体系，并安全地写入 / 更新项目根目录的 `AGENTS.md` / `CLAUDE.md`。

## 当前状态

V0.1 CLI Core — 详见 [progress.md](progress.md) 与 [docs/architecture/2026-05-08-technical-stack-and-delivery-plan.md](docs/architecture/2026-05-08-technical-stack-and-delivery-plan.md)。

## 快速开始

```bash
npm install
npm run build

# 先 dry-run 看一眼会做什么
node dist/cli/index.js generate \
  --repo /abs/path/to/project \
  --name myproj \
  --prefix myproj- \
  --summary "项目一句话简介" \
  --kb /abs/path/to/knowledge-base \
  --dry-run

# 或者用语义更清晰的 preview（等价 generate --dry-run，绝不写盘）
node dist/cli/index.js preview \
  --repo /abs/path/to/project \
  --name myproj --prefix myproj- \
  --summary "项目一句话简介"

# 真正写入
node dist/cli/index.js generate \
  --repo /abs/path/to/project \
  --name myproj --prefix myproj- \
  --summary "项目一句话简介" \
  --kb /abs/path/to/kb

# 仅做 GitNexus 预检
node dist/cli/index.js gitnexus status --repo /abs/path/to/project

# 触发 gitnexus analyze
node dist/cli/index.js gitnexus analyze --repo /abs/path/to/project
```

## 主命令一览

- `ccsa generate` — 渲染并写入子代理；常用参数：
  - `--repo <abs>` 目标仓库绝对路径（必填）
  - `--name <n>` 项目名（必填）
  - `--prefix <p>` 代理文件前缀，例如 `myproj-`（必填）
  - `--summary <s>` 一句话简介（必填）
  - `--kb <path>` 知识库路径（可重复）
  - `--template <key>` 模板包名，默认 `default-rd`
  - `--dry-run` 只输出计划，不落盘
  - `--force` 允许覆盖 `.claude/agents/` 已有同名文件
  - `--skip-gitnexus` 跳过 GitNexus 预检
  - `--allow-base-when-not-ready` GitNexus 未就绪时仍生成基础模板
  - `--no-agents-md` / `--no-claude-md` 不动对应根文档
- `ccsa preview` — 同 `generate --dry-run`，但不暴露 `--force`，语义更清晰，专门用来"只看计划"
- `ccsa gitnexus status --repo <abs>` — 跑 `gitnexus status` 并归类（ready / stale / not_indexed / command_failed / timeout）
- `ccsa gitnexus analyze --repo <abs>` — 触发 `gitnexus analyze`

## 目录结构

```
src/core      schema / discovery / gitnexus / templates / writers / pipeline
src/cli       commander 入口与子命令
templates/    default-rd（agents 模板 + root-docs 模板）
docs/         架构与计划文档（请优先阅读）
```

## 写入约定

- 所有代理文件落在 `<repo>/.claude/agents/`。
- `AGENTS.md` / `CLAUDE.md` 的更新走可识别注入区块：
  - `<!-- subagents-assembly-line:start -->`
  - `<!-- subagents-assembly-line:end -->`
- 已存在但 marker 重复 / 顺序错乱 / 不平衡时，写入器会**拒绝改写**并明确提示人工处理，绝不静默覆盖用户原有内容。
- 同一份输入二次运行是幂等的：内容相同直接 skip。

## 进一步开发

- 编译：`npm run build`
- 直接跑源码：`npm run dev -- generate --repo ...`（走 tsx）
- 跑测试：`npm test`（基于 `node:test`，覆盖 GitNexus 状态分类 + 块注入策略）
- 新增模板包：在 `templates/<key>/manifest.json` 里描述 `agents / agentsReadme / rootDocs`，渲染层无需改动。
