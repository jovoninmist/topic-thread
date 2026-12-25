# Topic Thread

Local-first topic memory for long AI coding sessions: split a conversation into topic threads, a graph of events/facts/decisions with evidence, and route a question to 1–2 topic cards that an agent can inject into its context.

> **Status: pre-release.** Phase 0–3 are in place: shared core/protocol, a Node CLI and stdio MCP server, and Claude Code / Codex / Hermes / generic-MCP adapters. DSH is fully automatic. Claude has synthetic-tested `UserPromptSubmit` auto-inject and `Stop` auto-update hooks (auto-update needs an explicit judge endpoint); Codex/Hermes/generic are tool-based. No host CLI (Claude/Codex/Hermes) was available for live end-to-end validation. See [docs/host-support.md](docs/host-support.md). Nothing here is published to npm or plugin marketplaces yet.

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
| Claude Code | [`integrations/claude-code`](integrations/claude-code) | Pre-release — `UserPromptSubmit` auto-inject + `Stop` auto-update (explicit judge endpoint; synthetic tests), skill, optional MCP; no live CLI validation |
| Codex | [`integrations/codex`](integrations/codex) | Pre-release — plugin manifest, skill, AGENTS snippet, MCP config; tool-based only; no live CLI validation |
| Hermes | [`integrations/hermes`](integrations/hermes) | Pre-release — skill + MCP config; tool-based only; no live CLI validation |
| Cursor / Cline / Continue / Windsurf / Claude Desktop / OpenCode / Gemini CLI | [`integrations/generic-mcp`](integrations/generic-mcp) | MCP server + config example; tool-based only; no live per-client validation |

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

Current fully automatic adapter: follow [`integrations/dsh/README.md`](integrations/dsh/README.md). That package is a working DSH bundle and depends on the workspace `@topic-thread/core`. Adapter directories: `integrations/claude-code`, `codex`, `hermes`, `generic-mcp`.

The CLI has a write command `topic-thread ingest --scope ... --turn ... --user ... --assistant ...`; the MCP server exposes the same write path as `topic_ingest` only when started with `--allow-write`. The judge endpoint for these generic write paths must be explicit (`TOPIC_THREAD_JUDGE_BASE_URL` / `TOPIC_THREAD_JUDGE_MODEL`, or `OPENAI_BASE_URL`); DSH still defaults to its environment model. Tests: 29 DSH + 3 protocol + 5 CLI + 3 MCP + 3 Claude + 2 Codex + 1 Hermes + 1 generic = **47 passing**.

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
