# Packages

Status: the shared packages are being extracted in Phase 1–2. The working implementation currently lives in `integrations/dsh/lib/core` with host code in `integrations/dsh/lib/host`.

Planned:

- `packages/protocol` — shared types, JSON Schema, topic-card format, scope conventions, SQLite migration version.
- `packages/core` — store, routing, extraction, judge, transcript and settings; no host imports.
- `packages/cli` — `topic-thread` CLI (route/search/timeline/import/backfill/doctor).
- `packages/mcp` — stdio MCP server; read-only tools by default, write tools opt-in.

Do not add host-specific code here. See [docs/architecture.md](../docs/architecture.md) and [docs/adapter-contract.md](../docs/adapter-contract.md).
