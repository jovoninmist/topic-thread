# Generic MCP adapter

**Status: planned for Phase 3 — the Node MCP server is Phase 2.**

Targets: Cursor, Cline, Continue, Windsurf, Claude Desktop, OpenCode, Gemini CLI, and any stdio MCP client.

- Copy-paste MCP server config (per client) will live here.
- The server is read-only by default: `topic_route`, `topic_search`, `topic_timeline`, `topic_get`, `topic_neighbors`, `topic_evidence`, `topic_stats`.
- Write/ingest tools are opt-in and explicit. There is no automatic injection because these clients have no shared prompt hook.
- The portable skill explains when to call the tools.

See [docs/mcp.md](../../docs/mcp.md) and [docs/host-support.md](../../docs/host-support.md).
