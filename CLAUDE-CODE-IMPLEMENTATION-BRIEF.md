# Claude Code Implementation Brief

你现在接手的项目是：`/Users/admin/ai-developer/claude_code_subagents_assembly_line`

目标不是直接做 GUI，而是先完成 **V0.1 CLI Core**，让这个项目具备稳定的本地生成能力。

## 你必须先读的文件

1. `docs/architecture/2026-05-08-technical-stack-and-delivery-plan.md`
2. `docs/plans/2026-05-08-mvp-scope-and-breakdown.md`
3. `research/2026-05-08-subagent-generator-feasibility.md`
4. `progress.md`

如果你只读一个文件，请先读：
- `docs/architecture/2026-05-08-technical-stack-and-delivery-plan.md`

## 已锁定的产品与技术边界

### 产品边界
- 路线固定为：`V0.1 CLI Core -> V0.2 Electron Thin Shell -> V1.0 Dual Entry`
- 首版必须支持自动写入 `AGENTS.md/CLAUDE.md`
- GitNexus 首版做预检闸门，但后续允许一键 `analyze`
- 现在不做复杂智能化，不做多模板市场，不做 GUI 优先

### 技术栈
- Node.js 20+
- TypeScript 5
- npm
- Commander
- Zod
- Handlebars
- Node fs/path
- 可选 `execa`

## 你本轮要完成什么

按这个顺序推进：

### 1. 先定义 schema 和模板边界
至少明确：
- project
- guardrails
- roles
- generated artifacts manifest
- `AGENTS.md/CLAUDE.md` 注入策略

### 2. 再实现 GitNexus 预检与 analyze 入口
状态至少分成：
- ready
- stale
- not_indexed
- command_failed
- timeout

CLI 至少有：
- `gitnexus status`
- `gitnexus analyze`

### 3. 最后完成 render / preview / write 主闭环
要求：
- 渲染 `.claude/agents/*.md`
- 渲染 `.claude/agents/README.md`
- 自动创建或更新 `AGENTS.md/CLAUDE.md`
- 生成前给出新增 / 覆盖 / 跳过清单
- 生成后给出结果回执

## 重要约束

1. **不要先做 Electron GUI**
2. **不要跳过 progress.md 更新**
3. **不要粗暴覆盖已有 `AGENTS.md/CLAUDE.md`**
4. 优先用可识别注入区块更新：
   - `<!-- subagents-assembly-line:start -->`
   - `<!-- subagents-assembly-line:end -->`
5. 如果现有文件无法安全注入：
   - 停止自动改写
   - 给出人工处理提示

## progress.md 如何维护

每完成一个可验证的小阶段，请更新：
- 当前阶段
- 已完成
- 正在进行
- 下一步
- 阻塞 / 等待
- 最后更新

不要把 `progress.md` 写成长篇日报，它的目标是让任何人重新打开项目时，30 秒内知道开发到了哪里。

## 你交付时应该能回答的问题

1. 当前 schema 是否稳定到可以支撑 GUI 以后复用？
2. GitNexus 预检是否已经能区分不同失败态？
3. 是否已经能在本地稳定生成一套默认研发模板？
4. `AGENTS.md/CLAUDE.md` 是否可以安全创建 / 更新？
5. `progress.md` 是否已经反映真实进度？

## 建议输出方式

开发时优先产出：
- 代码
- 小而清晰的目录结构
- 能跑的 CLI 入口
- 可复用模板
- 被更新过的 `progress.md`

开发完成后，再把结果带回给我，我会继续用 Multica 做验收和后续推进。
