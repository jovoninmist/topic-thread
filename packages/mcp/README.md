# @topic-thread/mcp

stdio Model Context Protocol server for Topic Thread.

**Read-only tools:** `topic_route`, `topic_search`, `topic_timeline`, `topic_get`, `topic_neighbors`, `topic_evidence`, `topic_stats`. No model call, no writes.

```bash
node packages/mcp/bin/topic-thread-mcp.js --db ~/.topic-thread/graph.db [--scope dsh:<sessionId>]
```

Optional write tool: start with `--allow-write` to expose `topic_ingest(user_text, assistant_text, turn, scope?)`. It calls the judge endpoint configured by `TOPIC_THREAD_JUDGE_BASE_URL` / `TOPIC_THREAD_JUDGE_MODEL` (or `OPENAI_BASE_URL`); with no endpoint it returns an error. The default stays read-only.

The server reads newline-delimited JSON-RPC on stdin and writes responses on stdout. Diagnostics go to stderr. Default DB: `$TOPIC_THREAD_DB_PATH` then `$TOPIC_THREAD_DB` then `~/.topic-thread/graph.db`.

## MCP client config sketch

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

If the database has multiple scopes, pass `--scope` at startup or a `scope` argument on each tool call. Host adapters will set the scope to the current session; generic MCP clients usually need an explicit scope.

Write/ingest tools are not included in this pre-release (Phase 3). The server is local stdio only.

Status: pre-release, not published.
