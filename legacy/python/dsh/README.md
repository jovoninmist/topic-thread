# DSH（DeepSeek Harness）安装包 · topic-threads autopilot v0.3.0

让 DSH 的**每一个会话自动**：
- 用户每发一句话 → 自动把 1–2 张话题卡注入上下文（`UserPromptSubmit` hook，纯本地、不调 LLM）
- 每轮答完 → 自动把这条消息落库、判话题、长新节点/边（`Stop` hook，1 次小模型判官调用）

> 前提：本机有 `python3`（>=3.10）与 `topic-threads`（见下）。

## 1. 安装 topic-threads

```bash
# 用本包里的源码（推荐）
pip install -e ./topic-threads
# 或只装 CLI（不需要 MCP）:
pipx install ./topic-threads
```
确认：`topic-threads --version` → `0.3.0`

## 2. 放 hook 脚本 + skill

```bash
mkdir -p ~/.dsh/topic-threads
cp dsh/dsh_hook.py ~/.dsh/topic-threads/
mkdir -p ~/.dsh/skills/topic-threads
cp skills/topic-threads/SKILL.md ~/.dsh/skills/topic-threads/SKILL.md
```

## 3. 配判官（post 用）

在 DSH 能读到的环境（或 `~/.dsh/settings.local.yml` 的 env）里设：

```bash
export OPENAI_BASE_URL=https://api.realyu.fun/v1      # 任意 OpenAI 兼容；也可以本地 ollama
export OPENAI_API_KEY=sk-...
export TOPIC_THREADS_JUDGE_MODEL=deepseek-flash
export TOPIC_THREADS_DB=~/.topic-threads/dsh.db
```

## 4. 注册 hooks（二选一）

**A. 用 `dsh-extensions` 插件的 Hooks 页面**（推荐，可视化）：
把 `dsh/hooks.dsh.json` 里「hooks」这一整块粘进去（或按你们页面的字段逐条填）。

**B. 直接放 DSH 的 hooks 配置文件**：把 `hooks.dsh.json` 的内容合并进 DSH hooks 配置。
（若你的 DSH 用 Claude Code 的 hooks 结构，用 `hooks.claude.json`。）

> DSH 事件：`UserPromptSubmit`（可注入 stdout 上下文）→ 我们跑 `dsh_hook.py prompt`；
> `Stop`（回合结束）→ 跑 `dsh_hook.py stop`。

## 5.（可选）加 MCP 工具

把 `dsh/mcp.json.example` 里的条目加到 DSH 的 MCP 配置：
```json
{"mcpServers": {"topic-threads": {"command": "topic-threads", "args": ["serve","--db","/Users/you/.topic-threads/dsh.db","--transport","stdio"]}}}
```
会多 6 个只读工具：`topic_route / topic_get / topic_neighbors / topic_timeline / topic_search / topic_evidence`

## 6.（可选）给旧历史做冷启动

```bash
topic-threads build --input ~/.dsh/<旧会话>.jsonl --db ~/.topic-threads/dsh.db
# 或用 Claude Code / Codex 的会话 jsonl（自动识别）
```

## 验证

1. 新开 DSH 会话，发一句「帮我回忆一下之前聊过的话题」→ 输入上方应能看到注入的【历史话题卡】上下文；
2. 发一句「我们决定周五发布」→ 看 `topic-threads stats --db ~/.topic-threads/dsh.db` 节点数有没有涨。

## 注意

- hooks 里命令用 `python3`；Windows 请改成 python 可执行文件的绝对路径。
- `Stop` 后调 1 次小模型（~1s），在后台由 hook 同步跑；DSH 会等 hook 退出，介意延迟可把它写成 `nohup ... &` 或先不管（DSH 的 Stop 是回合结束后，不阻塞回答展示）。
- DB 在 `~/.topic-threads/` 不在仓库里，含聊天内容，注意别提交。
