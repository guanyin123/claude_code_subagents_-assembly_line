# Progress

- 项目：Claude Code Subagents Assembly Line
- 最后更新：2026-05-08
- 当前阶段：V0.1 CLI Core — 主闭环 / 中文化 / 单元测试 / 模板深度（骨架抽自 Poker 样例）全部就位，等待真实项目验收

## 已确认决策
- GUI/CLI 路线：`V0.1 CLI Core -> V0.2 Electron Thin Shell -> V1.0 Dual Entry`
- 首版需要自动写入 `AGENTS.md/CLAUDE.md`，使用块级注入（`<!-- subagents-assembly-line:start/end -->`）
- GitNexus 首版做预检闸门（5 状态分类），CLI 提供一键 `analyze` 入口
- Node 20 + TypeScript 5 + Commander + Zod + Handlebars + execa + picocolors
- 模板包默认采用 `default-rd`（7 角色：orchestrator / planner / researcher / builder / reviewer / debugger / scribe）

## 已完成
- 锁定方案与文档（`docs/architecture/...`、`docs/plans/...`、`research/...`）
- 项目骨架：`package.json`、`tsconfig.json`、`src/`、`templates/`、`README.md`、`.gitignore`
- Zod schema 三件套：`AppConfig`、`PlannedArtifact / Preview / Receipt`、`GitNexusStatus`（ready / stale / not_indexed / command_failed / timeout）
- Discovery：`checkRepo`（是否存在/是否目录/是否 .git/是否绝对路径）+ `checkOutput`（写权限）
- GitNexus 子模块：`runCommand`（execa 包装，永不抛错） + `classifyStatus`（按文本特征分到 5 个状态） + `checkGitNexusStatus` + `runGitNexusAnalyze`
- 模板包 `templates/default-rd/`：7 个 `.md.hbs` 角色 + `agents/README.md.hbs` + `root-docs/AGENTS.block.md.hbs` + `root-docs/CLAUDE.block.md.hbs` + `manifest.json`
- 渲染引擎：`loadTemplateManifest`（找 `templates/<key>/manifest.json` 并校验）+ `buildCommonVariables` + `renderAll`（Handlebars，无转义）
- 写入闭环：`buildPreview` 给出 new/overwrite/skip/block-create/block-update；`writeArtifacts` 输出结构化 `GenerateReceipt`；`mergeBlock` 严格守护 `AGENTS.md/CLAUDE.md`（重复 / 顺序错乱 / 不平衡 marker 一律拒绝改写）
- Pipeline：`runGenerate(config, options)` 串起 discovery → gitnexus → render → preview → write
- CLI：`ccsa generate` / `ccsa preview` / `ccsa gitnexus status` / `ccsa gitnexus analyze`，支持 `--dry-run` / `--force` / `--skip-gitnexus` / `--allow-base-when-not-ready` / `--no-agents-md` / `--no-claude-md`
- 本地烟测：在临时 git 仓库内完成 dry-run、写入、二次幂等、块替换、`duplicate-markers` 拒写、`gitnexus status` 在未索引仓库正确归类为 `not_indexed`
- 全量中文化：`README.md`、源码注释、CLI 用户向文案、7 个角色模板正文、`agents/README.md.hbs`、根文档块、`manifest.json` 中的 description / title 全部中文
- 单元测试：`npm test` 跑 `tests/classify.test.ts` + `tests/merge-root-docs.test.ts`，覆盖 5 个 GitNexus 状态分类与 7 种块注入分支，22 用例全过
- 模板包内每个角色支持自带默认 model（`manifest.json#agents[].defaults.model`），CLI `--model` 显式传则全局覆盖，不传则用模板默认；当前默认：planner / researcher / orchestrator / scribe = sonnet；builder / reviewer / debugger = opus
- 模板深度大改：参照 `wiki/projects/poker/agent-system` 的骨架抽出"中性版本"，状态机术语保留（intake → clarify → plan → dispatch → executing → review → human_decision → archive → done + blocked / aborted），双工作流保留（new 流 Debugger→Reviewer / refactor 流 Reviewer→Debugger），反馈三级（Critical / Warning / Suggestion）保留，错误分级处置 + 现场保护原则保留；7 个角色平均长度 1414/7 ≈ 200 行，相比之前 50-60 行扩 ~4×；不带任何 Poker / Flutter 业务词，中性化校验通过

## 正在进行
- 等待用户在真实项目内执行 `ccsa generate --repo <path> --name ...` 做验收

## 下一步
1. 用户在真实项目（含 GitNexus 已 analyze 的仓库）跑一次完整生成
2. 根据回执补强：preview 文案、错误信息、模板正文细节
3. 准备 V0.2 Electron Thin Shell（封装 pipeline，不重写核心）

## 阻塞 / 等待
- 无技术阻塞；等待真实项目验收反馈

## 关键文档
- `docs/architecture/2026-05-08-technical-stack-and-delivery-plan.md`
- `docs/plans/2026-05-08-mvp-scope-and-breakdown.md`
- `research/2026-05-08-subagent-generator-feasibility.md`
- `CLAUDE-CODE-IMPLEMENTATION-BRIEF.md`
- `README.md`（quick start）

## 交付清单（开发者快查）
- 编译入口：`npm run build` → `dist/cli/index.js`（也可 `npm run dev` 经 tsx 直接跑 src）
- 主命令：
  - `ccsa generate --repo <abs> --name <n> --prefix <p> --summary <s> [--kb <path>...] [--dry-run] [--force] [--skip-gitnexus]`
  - `ccsa preview --repo <abs> ...`（等价 generate --dry-run，不暴露 --force）
  - `ccsa gitnexus status --repo <abs>`
  - `ccsa gitnexus analyze --repo <abs>`
- 测试：`npm test`（基于 node:test + tsx，无额外测试框架依赖）
- 注入 marker：`<!-- subagents-assembly-line:start -->` … `<!-- subagents-assembly-line:end -->`
- 模板加新包：在 `templates/<key>/manifest.json` 描述 agents + agentsReadme + rootDocs，渲染层不需要改

## 更新规则
每次完成一个可验证小阶段后更新：已完成 / 正在进行 / 下一步 / 阻塞 / 最后更新日期。保持 30 秒可读。
