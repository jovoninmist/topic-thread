# topic-threads

> **Give your AI a way back.**
> Local-first conversation memory & topic retrieval for AI agents.

Turn a long conversation into **topic threads + a node graph** (topics, events, facts, decisions),
then answer from **1–2 topic cards** instead of the whole transcript — with a pointer back to the
**original messages**.

Any agent works — Codex, Claude Code, Hermes, DSH, or your own — via CLI or an MCP server.
No hosted service, no account: one SQLite file + any OpenAI-compatible endpoint (or local Ollama).

```
long conversation (many mixed topics)
        │  build   (LLM extraction — your endpoint)
        ▼
node graph: topic / event / fact / decision + edges (属于 · 因果 · 支撑 · 相关)
        │  route   (TF-IDF + date routing; no LLM)
        ▼
1–2 topic cards (+ evidence) → into the prompt → answer
```

`route` / `panel` / MCP **never call an LLM** — pure local SQLite + TF-IDF.

## Why

Long conversations get messy: the model confuses topics, forgets numbers, and the prompt explodes.

Author self-test on a 63-question set over a 3,500-message conversation (private; the dataset is **not**
shipped — reproduce on your data with [`benchmarks/run_eval.py`](benchmarks/run_eval.py)):

| Method | Accuracy | Avg prompt tokens |
|---|---|---|
| A: recent 18k chars (linear) | 28.6% | 14,147 |
| B: BM25 RAG (top-12 chunks) | 84.1% | 7,379 |
| **C: topic node graph (top-2 cards)** | **96.8%** | **4,672** |

> Treat this as a direction, not proof — bring your own transcript and golden questions.

## Install

```bash
pipx install topic-threads              # CLI only (no MCP dependency)
pipx install "topic-threads[mcp]"       # + MCP server (for Codex / Claude Code / …)
# from a checkout:
pip install -e ".[mcp]"
```

## Quickstart

```bash
export OPENAI_BASE_URL=https://api.openai.com/v1   # or http://localhost:11434/v1 (Ollama) etc.
export OPENAI_API_KEY=sk-...
export TOPIC_THREADS_MODEL=gpt-4o-mini

# 1) build a graph from any transcript (auto-detects format)
topic-threads build --input chat.jsonl --db .topic.db
topic-threads build --input ~/.claude/projects/<proj>/<session>.jsonl --db .topic.db
topic-threads build --input ~/.codex/sessions/2026/12/23/rollout-xxx.jsonl --db .topic.db
topic-threads build --input chat.md --db .topic.db          # "User: ..." / "Assistant: ..."

# 2) ask: see which topic lines it routes to and the exact context it would inject
topic-threads route "Why did we drop the original plan?" --db .topic.db

# 3) browse graph + timeline locally (binds 127.0.0.1 by default, no auth)
topic-threads panel --db .topic.db --port 8811             # http://127.0.0.1:8811

# 4) expose as MCP (stdio) to Codex / Claude Code / anything
topic-threads serve --db .topic.db --transport stdio
```

### Supported inputs

| Source | How |
|---|---|
| Claude Code sessions | `~/.claude/projects/**/*.jsonl` |
| Codex CLI sessions | `~/.codex/sessions/**/*.jsonl` |
| Generic JSONL | `{"role":"user|assistant","content":"...","ts":1}` |
| Markdown / text | lines starting with `User:` / `Assistant:` (also 用户/助手) |
| A directory | loads **all** `*.jsonl` under it (oldest → newest by mtime) |

`examples/demo/messages.jsonl` is the minimal format example.

## Use in your agent

### A. MCP (recommended; any MCP client)

**Codex** (`~/.codex/config.toml`):
```toml
[mcp_servers.topic-threads]
command = "topic-threads"
args = ["serve", "--db", "/abs/path/.topic.db", "--transport", "stdio"]
```

**Claude Code** (`.mcp.json`):
```json
{
  "mcpServers": {
    "topic-threads": {
      "command": "topic-threads",
      "args": ["serve", "--db", "/abs/path/.topic.db", "--transport", "stdio"]
    }
  }
}
```

**Hermes / DSH / any other agent**: if it can start a stdio MCP server, point it at the same command;
otherwise use the CLI (that is all the skill does).

MCP tools (read-only):

| Tool | What |
|---|---|
| `topic_route(question, k=2)` | question → 1–2 topic cards + evidence (context to inject) |
| `topic_get(node_id)` | one node (with detail/evidence) |
| `topic_neighbors(node_id, depth=1)` | neighbours + edge relations |
| `topic_timeline(date="12-16")` | events/facts/decisions for a day or range |
| `topic_search(query)` | keyword / TF-IDF search over nodes |
| `topic_evidence(node_id)` | **original messages** referenced by a node (`ev` = `#1,#7`) |

### B. Skill / prompt-file (no MCP needed)

Copy [`skills/topic-threads/SKILL.md`](skills/topic-threads/SKILL.md) into your agent's skills dir
(or tell the agent to read it). It explains when to run `topic-threads route/search/timeline`
and the rules (only use what's in the context; say "unknown" otherwise; cite evidence).

## CLI

```
topic-threads build  --input <file|dir> [--format auto|jsonl|markdown|codex|claude-code] [--scope S] [--db F]
topic-threads route  "<question>" [--k 2] [--scope S] [--json]
topic-threads panel  [--host 127.0.0.1] [--port 8811]
topic-threads serve  [--transport stdio|sse|streamable-http]
topic-threads import-graph graph.json --scope X
topic-threads stats | search <q> | timeline --date MM-DD
```

## Autopilot (v0.3) — per-turn pre/post hooks

```bash
# pre: print 1-2 topic cards to inject (LOCAL, no LLM)
topic-threads pre --text "用户这句话" --thread <session-id> --db <db>

# post: save messages + judge topic (new/existing) + grow nodes/edges (1 small LLM call)
topic-threads post --text "用户这句话" --reply "助手回复" --thread <session-id> --db <db>
```

DSH (DeepSeek Harness) bundle is in [`dsh/`](dsh/README.md) — `dsh_hook.py` + `hooks.json` + skill + MCP example.
Enable it in DSH: `UserPromptSubmit` hook → `dsh_hook.py prompt`; `Stop` hook → `dsh_hook.py stop`.
See [`README-DSH.md`](README-DSH.md) for the short install steps.

> The Octop gateway can also call this automatically (pre-turn inject + post-turn background update).

## Evidence, scope, fallback (v0.2.1)

- **Evidence**: `build` also stores the raw transcript (`messages` table). A node's `ev` (`#N`)
  points to a 1-based message index; `topic_evidence(node_id)` returns those original messages.
- **Scopes**: one conversation = one `scope`; a DB can hold several. If there is more than one scope
  and you don't pass `--scope`, the tool **errors** (prints the available scopes) instead of silently
  picking the biggest one. Single-scope DBs work without `--scope`.
- **Fallback**: if `topic_route` hits no topic, it falls back to BM25 over raw messages and returns
  `fallback: "messages"` with the matching excerpts.
- **History**: when the same `(type, label)` appears again across chunks, the latest summary/time/ev
  wins and the previous summary is kept in `history` (migration included).

## Design

- **Node**: `id, type(topic|event|fact|decision), label, summary, detail, time, ev, history`
- **Edge**: `src, dst, rel(属于|因果|导致|支撑|相关), ev`
- **Tables**: `nodes`, `edges`, `messages`, `meta` — one SQLite file
- **Route**: ① date routing (`12-16`, `12月16日`, `2026-12-16`) ② TF-IDF over topics → top 1–2 cards
  ③ children + cross-topic edges + `detail` ④ raw-message fallback if no hit
- **Extract**: 40 messages/chunk → strict JSON → merge by `(type, label)` → scrub secrets on **all**
  fields → transactional import (refuses an empty graph — never wipes old memory)
- **Security**: panel binds `127.0.0.1` by default; all panel text is HTML-escaped; no auth —
  don't expose `--host 0.0.0.0` to untrusted networks
- **No external service**: local SQLite; only `build` calls the OpenAI-compatible endpoint you choose

## Benchmarks

See [`benchmarks/README.md`](benchmarks/README.md): an A/B/C harness (linear / BM25 RAG / topic graph)
plus a golden-question format. Bring your own transcript.

## Limits / Roadmap

- v0.2: single-user local tool, no auth, SQLite only
- TODO: incremental build, FTS5/synonym boost, decision-version view in panel, embedding plugin (optional),
  more adapters (ChatGPT export, Cursor), public benchmark dataset, LLM-judge blind eval

## Contributing / Security / License

- Issues & PRs welcome — see [CONTRIBUTING.md](CONTRIBUTING.md)
- Report vulnerabilities via [SECURITY.md](SECURITY.md)
- License: [MIT](LICENSE)
