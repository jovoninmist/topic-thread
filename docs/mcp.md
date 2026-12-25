# MCP

> Status: **available pre-release** in `packages/mcp` (`@topic-thread/mcp`, 7 read-only tools; optional write tool with `--allow-write`). The upstream Python MCP server is also preserved in `legacy/python/src/topicthreads/mcp_server.py` for reference.

## Transport

- stdio (the portable default)
- one local SQLite DB
- default scope comes from the host/session; a `scope` argument may select an existing scope when the user asks for it
- no network access from the server itself

## Read-only tools

| Tool | Input | Output |
|---|---|---|
| `topic_route` | question, k?, scope? | 1–2 topic cards with child items and evidence |
| `topic_search` | query, limit?, scope? | ranked nodes |
| `topic_timeline` | date?, start?, end?, scope? | events/facts/decisions in date order |
| `topic_get` | node_id, scope? | one node with detail and evidence refs |
| `topic_neighbors` | node_id, depth?, scope? | neighbors and edges |
| `topic_evidence` | node_id, scope? | original messages referenced by the node |
| `topic_stats` | scope? | node/edge/message counts and judge status |

All read-only tools must be safe to call repeatedly and must not call a model.

## Write tools (opt-in)

The pre-release MCP server includes one write tool, `topic_ingest`, only when started with `--allow-write`:

- `topic_ingest(scope?, user_text, assistant_text, turn, session_id?)` — store a real user/assistant turn and run the judge; returns the merge result. It is one step (ingest + judge) rather than separate `topic_ingest`/`topic_end_turn`.

The generic judge bridge requires an explicit endpoint: `TOPIC_THREAD_JUDGE_BASE_URL` (or `TOPIC_THREADS_JUDGE_BASE_URL` / `OPENAI_BASE_URL`) and `TOPIC_THREAD_JUDGE_MODEL`. It does **not** silently default to localhost, and it does not use DSH's environment model. Without a configured endpoint the write tool returns an error; it never fabricates a topic. DSH's own adapter continues to use `judgeMode: dsh`.

A planned `topic_end_turn` (judge a turn ingested separately) is not included yet. The read-only default remains seven tools; clients that want writes must opt in.

## Config sketch (generic client)

```json
{
  "mcpServers": {
    "topic-thread": {
      "command": "node",
      "args": ["/absolute/path/to/topic-thread/packages/mcp/bin/topic-thread-mcp.js", "--db", "/absolute/path/to/graph.db"]
    }
  }
}
```

In a published install the bin is `topic-thread-mcp`. Example host snippets (Claude Code, Codex, Hermes, generic clients) live under `integrations/*`; those adapter installers are still Phase 3. The server is newline-delimited JSON-RPC over stdio.

## Security

- Do not expose the server beyond local stdio in the first release.
- Do not accept arbitrary file paths or shell commands from tool input.
- The DB path is a server startup argument, not a model-controlled tool argument.
