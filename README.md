# Topic Thread

Local-first topic memory for long AI coding sessions: split a conversation into topic threads, a graph of events/facts/decisions with evidence, and route a question to 1–2 topic cards that an agent can inject into its context.

> **Status: pre-release.** Phase 0–2 are in place: shared core/protocol, a Node CLI and a stdio MCP server. The DSH native bundle under [`integrations/dsh`](integrations/dsh) is the only working host adapter today; Claude Code, Codex, Hermes, and generic MCP host adapters are planned (Phase 3). See [docs/host-support.md](docs/host-support.md). Nothing here is published to npm or plugin marketplaces yet.

## Why

Long sessions usually lose earlier decisions, dates, and evidence. Topic Thread keeps a local, queryable graph:

- **Topic cards** — a small context block with the topic, decisions/facts and evidence references.
- **Evidence** — every node can point back to the original messages (`#idx`).
- **Host-native** — each adapter uses the host's own hooks/tools; the graph logic is shared.
- **Local-first** — SQLite on the user's machine; routing and search do not call a model.
- **BYO model** — the judge uses the environment's model by default; no hard-coded localhost model.

## Host support

| Host | Adapter directory | Status |
|---|---|---|
| DeepSeek Harness (DSH) | [`integrations/dsh`](integrations/dsh) | **Available (pre-release)** — native hooks, tools, commands, panel |
| Claude Code | `integrations/claude-code` | Planned (Phase 3) — hooks + skill + MCP |
| Codex | `integrations/codex` | Planned (Phase 3) — skill/AGENTS + MCP |
| Hermes | `integrations/hermes` | Planned (Phase 3) — plugin/hooks + skill + MCP |
| Cursor / Cline / Continue / Windsurf / Claude Desktop / OpenCode / Gemini CLI | `integrations/generic-mcp` | Planned (Phase 3) — MCP tools and skill snippets |

Auto-injection and auto-update depend on the host's extension points. Tool-based access does not imply automatic injection. See [docs/host-support.md](docs/host-support.md) for the honest matrix.

## Repository layout

```text
topic-thread/
├── README.md / LICENSE / CONTRIBUTING.md / SECURITY.md / CHANGELOG.md / ROADMAP.md
├── .github/                    CI, release, issue and PR templates
├── docs/                       architecture, data model, host support, privacy, ADRs
├── packages/                   shared core + protocol + CLI + MCP server (pre-release)
├── integrations/
│   ├── dsh/                    current native DSH bundle (package: dsh-topic-threads)
│   ├── claude-code/            planned adapter
│   ├── codex/                  planned adapter
│   ├── hermes/                 planned adapter
│   └── generic-mcp/            planned generic MCP install snippets
├── skills/topic-thread/        portable agent skill (planned for Phase 2–3)
├── examples/                   synthetic sessions and host notes
├── tests/conformance/          shared contract fixtures
├── benchmarks/                 evaluation entry points
└── legacy/python/              upstream topic-threads v0.3.0 source (MIT, reference)
```

The local product metadata (`product.yaml` / `PRODUCT.md`) lives one level above this repository and is not part of the public repo.

## Development

Requirements: Node >= 24 and pnpm 11.

```bash
pnpm install
pnpm -r test
pnpm --filter dsh-topic-threads test
node packages/cli/bin/topic-thread.js --help
node packages/mcp/bin/topic-thread-mcp.js --help
```

Current implemented adapter: follow [`integrations/dsh/README.md`](integrations/dsh/README.md). That package is already a working DSH bundle and depends on the workspace `@topic-thread/core`. Tests: 29 DSH adapter + 3 protocol + 3 CLI + 2 MCP = **37 passing**.

The original Python/CLI/MCP implementation is preserved under [`legacy/python`](legacy/python) for provenance and behavioral reference. It is not the runtime for the current adapters.

## Documentation

- [Architecture](docs/architecture.md)
- [Data model](docs/data-model.md)
- [Host support matrix](docs/host-support.md)
- [Adapter contract](docs/adapter-contract.md)
- [MCP](docs/mcp.md)
- [Privacy](docs/privacy.md)
- [Publishing](docs/publishing.md)

## Upstream and license

This repository is a DSH-native and multi-host evolution of `topic-threads` v0.3.0 (Python/CLI/MCP), MIT licensed, Copyright (c) 2026 topic-threads contributors. The original license and source are preserved in [`legacy/python`](legacy/python). New code is MIT, Copyright (c) 2026 jovon and contributors. See [LICENSE](LICENSE).
