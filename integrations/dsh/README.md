# dsh-topic-threads

把一条很长的 DSH 会话记成一张**本地话题图**：话题（topic）、事件（event）、事实（fact）、决定（decision）四类节点，带证据和演进历史。每轮用户发言前，插件从当前会话的话题图里检索 1–2 张话题卡，注入为该轮的上下文；每轮回答结束后，后台用判官模型把这一轮的要点合并进图。

这是原 `topic-threads v0.3.0`（Python/CLI/MCP）的 **DSH 原生重写**：不依赖 Python，不依赖 MCP，不需要单独的账号或托管服务。核心只用 Node 24 内置能力（`node:sqlite`、`fetch`、`AbortSignal`）。

> 上游：`topic-threads v0.3.0`，MIT，Copyright (c) 2026 topic-threads contributors。原始版权与许可声明保留在本仓库的 [LICENSE](LICENSE) 中。

## 功能

- **自动注入**：`agent/pre-step` 读取当前会话的话题图，把相关话题卡追加进当前 step 的 `messages`；纯本地 SQLite 查询，不调模型。
- **短跟进**：`继续`、`继续之前的操作`、`然后呢`、`详细说说` 等会用上一轮已保存的消息构造检索查询，避免当前句太短而检索不到话题。
- **自动更新**：`turn/end` 后异步调用判官，追加消息副本、合并/更新话题节点与子节点。
- **容错**：判官失败、返回非 JSON、或没有有效话题时，**只保留消息副本，不改图**；不会用用户原文硬造话题。
- **合并**：话题、决定、事实按 `(type, 规范化 label)` 合并；重复说同一件事不会无限膨胀；旧摘要进 `history`。
- **证据**：节点 `ev` 指向原始消息（`#idx`）；`topic_evidence` 和面板可回看原文。
- **幂等**：按 `(session_id, turn)` 认领判官任务；按 `(scope, src_id)` 去重消息。
- **7 个只读工具**、**6 个斜杠命令**、**侧边栏面板**、**插件行配置页**。
- **旧库兼容**：可以导入旧版 `topic-threads` 的 `.topic.db` 中的一个 scope；旧库结构会在原地迁移。
- **当前会话回填**：`/topic-backfill` 从本会话的完整 DSH 日志重建话题图。

## 安装

要求：DSH `0.2.2-rc.3`、Node `>=24`。

安装到本地 profile：

1. 打开 **Plugins → Add plugin**，填入本插件目录的绝对路径。
2. 或让 DSH 的 plugin manager 执行 `install_bundle`，`target` 用同一绝对路径。
3. 安装后确认 bundle 行启用、`fiber` 为 active；客户端改动通常需要刷新页面。

**默认判官复用你当前 DSH 环境的模型**（`judgeMode: dsh`，当前会话 route / 环境默认模型）；不需要额外 API key。也可以切到 `local`，用你自己的 OpenAI 兼容端点（例如本机 Ollama / vLLM / Qwen server）。

## 自动行为

默认：

| 行为 | 默认 | 说明 |
|---|---|---|
| `autoInject` | 开 | 每个用户回合的第一个 step，检索当前会话的话题图并注入 1–2 张话题卡；检索不调模型。 |
| `autoUpdate` | 开 | `turn/end` 后异步判官；只处理 `completed` / `max-tokens` 的回合。 |
| `includeSubagents` | 关 | 默认不对子代理会话做自动注入/更新；工具和命令仍可用。 |
| `maxCards` | 2 | 每次最多注入几类话题卡（1–3）。 |
| `maxInjectChars` | 2500 | 注入上下文的最大字符数。 |
| `fallbackToMessages` | 开 | 没命中话题时，回退到原始消息检索。 |
| `judgeMode` | `dsh` | 判官/建图复用当前 DSH 环境的模型（默认）；可切到 `local`，并用 `judgeBaseUrl`/`judgeModel` 指向自己的 OpenAI 兼容端点。不填写独立 key 时不会额外计费。 |
| `judgeTimeoutMs` | 60000 | 单次判官调用超时。 |
| `judgeMaxTokens` | 1200 | 判官输出上限（DSH 模式支持时会关闭 reasoning，并用一次翻倍重试兜住 max-tokens）。 |

注入卡片的形态（作为 `user/message` 写入会话日志，来源标记为 `plugin:dsh-topic-threads`）：

```
【历史话题卡｜自动检索，可能不相关，可忽略】
■ 话题：外网接入（12-23）
   端口映射与 DDNS
   - [决定] 先做端口映射（12-23）：...
【/历史话题卡】
```

`/topic-backfill` 等人工命令不受 `autoUpdate` 关闭影响；它们使用当前判官设置。

## 设置

**Plugins → Topic threads → 行配置**（`plugins.row.config`，key `dsh-topic-threads#topic-threads`），以及面板里的 **设置** 标签页，都能修改上面的字段。

DSH 0.2.2-rc.3 的 Web 客户端没有消费 `autoGenerate` 来生成 `Config` 表单，所以本插件把设置存在自己的 SQLite 里，并提供一个小型表单；修改立即生效，不需要重挂插件。

也可以用命令查看/修改：

```text
/topic-config
/topic-config autoInject false
/topic-config judgeMode dsh
/topic-config judgeMode local
/topic-config judgeBaseUrl http://127.0.0.1:11434/v1
/topic-config judgeModel qwen2.5:7b
```

`judgeMode: local` 只在你明确切换后生效；把 `judgeBaseUrl` / `judgeModel` 改成你自己的端点。local 的 `judgeTimeoutMs`、`judgeMaxTokens` 仍在设置里。

DSH 模式下，判官会在模型支持时关闭 reasoning（避免推理把输出预算吃光），默认 `judgeMaxTokens=1200`；遇到 `max-tokens` 或空文本会自动用翻倍预算重试一次。排查记录见 [docs/JUDGE.zh.md](docs/JUDGE.zh.md)。

数据库路径是启动时决定的，不放进运行时设置：

- 默认：`$DSH_HOME/storages/topic-threads/graph.db`（本机即 `~/.dsh-desktop/storages/topic-threads/graph.db`）
- 覆盖：环境变量 `TOPIC_THREADS_DB_PATH` 或 `TOPIC_THREADS_DB`

## 工具（模型可调用，只读）

| 工具 | 作用 |
|---|---|
| `topic_route(question, k?, scope?)` | 路由到 1–2 张话题卡（含子节点、跨话题边、补充项）；未命中时回退原文。 |
| `topic_search(query, limit?, scope?)` | 词元重叠搜索节点。 |
| `topic_timeline(date?, start?, end?, scope?)` | 按日期/区间列出事件、事实、决定。 |
| `topic_get(node_id, scope?)` | 取一个节点。 |
| `topic_neighbors(node_id, depth?, scope?)` | 取邻居与边。 |
| `topic_evidence(node_id, scope?)` | 回看节点引用的原始消息。 |
| `topic_stats(scope?)` | 节点/边/消息统计。 |

工具默认使用调用方当前会话的 scope（`dsh:<sessionId>`）。`scope` 参数只在用户明确要求查另一个已存会话时使用。所有工具都不调模型、不改库。

## 命令（人可调用）

| 命令 | 作用 |
|---|---|
| `/topic [问题]` | 查看会注入的话题卡；不带参数显示概览。 |
| `/topic-stats` | 当前会话节点/边/消息、回填进度、最近判官错误。 |
| `/topic-backfill [--replace]` | 从当前 DSH 会话的完整历史异步重建话题图。已有记忆时必须带 `--replace`。 |
| `/topic-import <dbPath> [--scope <name>] [--replace]` | 导入旧版 `topic-threads` `.topic.db` 中的一个 scope。目标已有记忆时必须带 `--replace`。 |
| `/topic-config [key value]` | 查看/修改设置。 |
| `/topic-reset --yes` | 清空当前会话的记忆（不可恢复；不影响其他会话）。 |

## 面板

左侧边栏的 **话题记忆** 入口打开一个独立面板；每条会话的「对话 / 轨迹」旁也新增一个 **话题** 页签（`conversation.view`），scope 自动锁定当前会话，图表 / 时间线 / 搜索直接复用，不用再去侧栏切会话。嵌入视图隐藏重复的大标题，并按「轨迹」的紧凑框架：32px 工具条、0.5px 分隔线、20px 视图切换按钮；详情开关改成眼睛图标，图例与画布按钮无边框、默认半透明、hover/focus 时完全显形。视觉审计见 [docs/VISUAL-AUDIT.zh.md](docs/VISUAL-AUDIT.zh.md)。

- **节点图**：话题（青）、事件（蓝）、事实（黄）、决定（紫）；按 topic 分簇的力导向布局（簇内连线引力 + 节点斥力 + 防重叠，簇间圆盘打包），话题簇带淡色圆角轮廓；参考 Obsidian 的进场淡入、随缩放渐显/渐隐的标签、悬停/选中聚光与缺省边中性色，焦点边带方向箭头，`↻ 重排` 可重播一次力导向；点击查看详情、拖动节点重排、滚轮缩放、拖动空白平移、双击空白复位；右侧详情栏可隐藏，图区会随之展开。布局选型见 [docs/LAYOUT.zh.md](docs/LAYOUT.zh.md)，视觉/交互参考见 [docs/DESIGN-REFERENCES.zh.md](docs/DESIGN-REFERENCES.zh.md)。
- **时间线**：顶部是可横向滚动的时间标尺，按天分带（`12-26` / `12-27`），带内只显示时间刻度；所有话题根节点统一排在标尺下方的同一条横带（标签错层防重叠），子节点再向下按时间分叉成树。话题↔话题的关系用虚线；**点击节点只在时间线内选中并打开右侧详情**，保持当前页签和滚动位置，不跳回节点图。
- **搜索**：按词元重叠搜索。
- **证据**：选中节点后自动加载 `ev` 指向的原始消息。
- **设置**：与插件行配置页相同的表单。

图很大时，节点图最多显示 600 个节点（优先保留话题和最近节点）；完整列表用时间线/搜索。面板是只读的（设置除外），不做删除；清空用 `/topic-reset --yes`。

## 数据与隐私

- 话题图、消息副本、设置和判官状态都在一个 SQLite 文件里：`$DSH_HOME/storages/topic-threads/graph.db`。默认目录 `0700`、文件 `0600`。
- **图节点字段**会做正则脱敏（`sk-...`、`Bearer ...`、`token=...`、手机号等），但**原始消息副本不做脱敏**，因为证据需要保留原文。不要把密钥粘进对话。
- 默认判官跟随当前 DSH 会话的模型路由，数据会按该模型提供方的规则处理；只有你主动切到 `local` 时，判官请求才发往 `judgeBaseUrl`。
- 自定义端点的 API key 只从环境变量 `TOPIC_THREADS_JUDGE_API_KEY` 读取，不写进数据库、不在 UI 回显。

## 回填与旧库兼容

- `/topic-backfill` 读取当前会话的 `sessionQuery.readSession` 事件流：只取真实用户消息（`source.kind === 'user'`）、每个完成回合的最后一条 assistant 文本；跳过注入的卡片、工具消息、系统消息和中止回合。它重建整张图和消息副本（`replace` 语义），成功后记录 `backfill_max_turn`，避免之后再次判官重复处理已回填的回合。
- 旧版 `topic-threads` 的 `nodes/edges/messages/meta` 结构与本插件兼容；打开旧库会补齐 `history`、`src_id`、`turn`、`created_at` 列。导入只复制一个 scope 到当前会话；不会修改源库。
- 目前不提供“浏览/批量导入历史 DSH 会话”：只支持当前会话回填 + 旧 `topic-threads` DB 导入。这是刻意控制的 v1 范围。

## 设计

- **一条会话一个 scope**：`dsh:<sessionId>`；旧库 scope 原样保留，导入时映射到当前会话。
- **节点**：`id` 前缀 T/E/F/D；`label`、`summary`、`detail`、`time`（规范化 `MM-DD[ HH:MM]`）、`ev`（`#idx` 列表）、`history`（旧摘要/时间/证据）。
- **边**：`属于`、`因果`、`导致`、`支撑`、`相关`；建图时由模型产出，判官只补 `属于`。
- **检索**：CJK 二元组 + ASCII 词元 TF-IDF 话题排序；日期路由；子节点/跨话题边/补充项；未命中时对原文做 IDF 重叠回退。
- **判官合并**：新话题只在 `topic_id: __new__` 且有 `new_label` 时创建；已有话题按 id 或标签复用；决定/事实按 `(type, label)` 合并；`topic_summary` 更新时旧摘要入 `history`；`topic_update` 追加到 `detail`；`__skip__` 表示这轮不记。
- **事件**：`agent/pre-step` waterfall 追加卡片；`ctx.on('session/event')` 捕获 `user/message`、`assistant/message`、`turn/end`；不新增 Session 事件类型。
- **存储**：`node:sqlite`，WAL + busy timeout；单进程单连接；事务包住每次写。
- **清理**：`ctx.effect` 关闭 DB、abort 在途模型调用；`ctx.on` 监听器由 DSH 自动释放。

## 验证

在源码仓库中：

```bash
node --test test/*.test.mjs
node --check index.js && node --check client.js
node scripts/live_smoke.mjs   # 可选：需要本地 OpenAI 兼容端点
```

已通过 29 个单元/集成测试；在真实 DSH 会话中验证过后台判官自动建图，以及 `agent/pre-step` 自动注入话题卡；7 个工具在会话中可调用。真实回合的判官验证使用了一个可选的本地 Qwen 端点；**发布默认的 `judgeMode: dsh` 路径由 runtime 测试覆盖，但还应在重载后的真实会话中确认一次**。浏览器面板的视觉渲染未做自动化浏览器验证。逐项状态见 [VERIFICATION.md](VERIFICATION.md)。

## 限制

- 当前会话回填只读 DSH 会话日志；不做历史 DSH 会话的批量建图。
- 没有 MCP server 和独立 CLI；这两个入口由原生工具/命令替代。上游 Python/CLI/MCP 版本是 `topic-threads v0.3.0`，本仓库不包含它。
- 面板是只读的（设置除外），没有删除按钮。
- 节点图最多渲染 600 个节点；时间线/搜索最多 1000/30 条。
- 判官每轮一次模型调用；默认使用当前 DSH 环境模型，按 DSH 的计费/额度走。切到 `local` 可以改用你自己的端点。
- 数据库假定单写者（DSH 桌面进程）；多进程同时写依赖 SQLite 的 WAL/busy timeout，未经压力验证。
- 浏览器客户端只做语法、工厂执行和 slot 注册的冒烟验证；没有自动化浏览器视觉测试。

## 文件结构

本包位于 monorepo 的 `integrations/dsh/`；共享 core 在同仓库 `packages/core/`，协议常量/Schema 在 `packages/protocol/`。`@topic-thread/core` 是 workspace 依赖，DSH 插件通过它使用共享存储/路由/抽取/判官逻辑。

```
integrations/dsh/             （包名仍为 dsh-topic-threads）
├── index.js              Host 入口：runtime + tools + commands + API
├── client.js             浏览器入口：侧边栏、节点图、时间线、搜索、设置
├── cordis.patch.yml      bundle patch（行 id: topic-threads）
├── package.json          dsh.bundle / dsh.client / exports / files / @topic-thread/core
├── lib/host/             runtime、tools、commands、api、version
├── locale/               插件显示元数据（en/zh）
├── docs/                 DETAIL / preview 图
├── icon.svg
├── test/                 29 个 node:test 测试（覆盖 packages/core）
└── scripts/live_smoke.mjs
```

共享包：`packages/core`（`@topic-thread/core`）与 `packages/protocol`（`@topic-thread/protocol`）。

## License

MIT
