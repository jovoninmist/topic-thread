# Generic MCP adapter

**Status: the Node MCP server is available (Phase 2); the per-client adapter snippets are Phase 3.**

Targets: Cursor, Cline, Continue, Windsurf, Claude Desktop, OpenCode, Gemini CLI, and any stdio MCP client.

- A copy-paste example is in `mcp-config.example.json`; replace the absolute paths and scope.
- The server: `node packages/mcp/bin/topic-thread-mcp.js --db <graph.db> [--scope <scope>]`.
- The server is read-only by default: `topic_route`, `topic_search`, `topic_timeline`, `topic_get`, `topic_neighbors`, `topic_evidence`, `topic_stats`.
- Write/ingest tools are opt-in and explicit. There is no automatic injection because these clients have no shared prompt hook.
- The portable skill explains when to call the tools.

See [docs/mcp.md](../../docs/mcp.md) and [docs/host-support.md](../../docs/host-support.md).
