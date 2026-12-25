---
name: topic-threads
description: "Long-conversation topic memory: split a long chat into topic threads + a node graph, route a question to 1-2 topic cards with evidence. Use whenever the user asks about earlier decisions/facts/dates in a long session (工作回溯 / 之前说过什么 / 某天发生了什么 / 谁负责什么)."
version: 0.1.0
license: MIT
platforms: [linux, macos, windows]
metadata:
  tags: [long-context, memory, knowledge-graph, topic-threads, recall, mcp]
---

# topic-threads · 长会话话题记忆

把一条很长的对话拆成「话题线（topic）+ 事件/事实/决定节点 + 边」，并支持按问题路由到 1–2 张话题卡。

## 什么时候用

- 用户问「之前说过的某个数字 / 某次决定 / 某天发生了什么 / 那件事最后怎么处理」
- 会话已经很长，担心中间话题串味
- 先 `route` 拿到上下文，再回答；**不要**把整段历史塞进 prompt

## 怎么调（两种方式任选）

### 1) 有 MCP（Codex / Claude Code / 支持 stdio 的 Agent）

server：`topic-threads serve --db <DB> --transport stdio`

工具：
- `topic_route(question, k=2)` → 命中话题 + 上下文（含证据）
- `topic_get(node_id)` / `topic_neighbors(node_id)` / `topic_timeline(date)` / `topic_search(query)`

### 2) 没有 MCP（任何能执行 shell 的 Agent）

```bash
topic-threads route "<问题>" --db <DB>
# 同义：timeline --date MM-DD / search "关键词" / stats
```

`route` 输出就是该问题的话题卡 + 证据，直接当上下文用。

## 规则（重要）

1. **先 route 再答**；只用返回上下文里出现过的信息。
2. 上下文里没有 → 明确说「不知道 / 之前没提过」，不要猜。
3. 引用时带证据（`详情` 或 `#消息号`）。
4. `route` 没命中（topics 为空）→ 用 `topic_search` / `topic_timeline` 再试一次；仍无 → 不知道。
5. 工具只读，不改库。
6. 问「某天」→ 用 `topic_timeline --date MM-DD`；问「某话题」→ `topic_route`。

## 一次性建图（需要 LLM 端点：OpenAI 兼容，或本地 Ollama）

```bash
export OPENAI_BASE_URL=http://localhost:11434/v1
export OPENAI_API_KEY=ollama
topic-threads build --input <transcript.jsonl|.md|Codex/Claude会话文件> --db .topic.db
```

输入支持：通用 JSONL、Markdown（User:/Assistant:）、Claude Code session `.jsonl`、Codex CLI session `.jsonl`（自动识别），也可直接给目录（取最新 jsonl）。
