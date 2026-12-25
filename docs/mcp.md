# MCP

> Status: **available pre-release** in `packages/mcp` (`@topic-thread/mcp`, 7 read-only tools). The upstream Python MCP server is also preserved in `legacy/python/src/topicthreads/mcp_server.py` for reference.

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

These write tools are **not included** in the pre-release MCP server yet; they are planned for Phase 3. Hosts without automatic hooks need a way to ingest a turn. Planned tools (disabled by default, enabled explicitly):

- `topic_ingest` — store a real user/assistant turn (idempotent by source id + scope + turn).
- `topic_end_turn` — run the judge for a completed turn and merge the graph.

The host adapter must supply the model bridge/judge configuration. Without a configured provider, `topic_end_turn` skips and records the reason; it never fabricates a topic.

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
