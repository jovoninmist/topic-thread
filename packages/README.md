# Packages

Status: shared packages are extracted and available pre-release. The DSH adapter imports `@topic-thread/core`; CLI/MCP are runnable from source and tested.

- `packages/protocol` — shared types, JSON Schema, topic-card format, scope conventions.
- `packages/core` — store, routing, extraction, judge, transcript and settings; no host imports.
- `packages/cli` — `topic-thread` CLI (route/search/timeline/get/neighbors/evidence/stats/scopes/import/doctor).
- `packages/mcp` — stdio MCP server; 7 read-only tools; write tools are not included yet.

Do not add host-specific code here. See [docs/architecture.md](../docs/architecture.md) and [docs/adapter-contract.md](../docs/adapter-contract.md).
