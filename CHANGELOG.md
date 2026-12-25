# Changelog

All notable changes to this project are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- GitHub-standard monorepo skeleton: root docs, CI, issue/PR templates, security policy, ADRs.
- Imported upstream `topic-threads` v0.3.0 source into `legacy/python/` with its MIT notice.
- Moved the existing DSH native bundle into `integrations/dsh/`; package name remains `dsh-topic-threads`.
- Host adapter directories and support matrix (Claude Code, Codex, Hermes, generic MCP) — planned, not yet implemented.
- Shared `@topic-thread/core` (store, routing, extraction, judge, transcript, settings, LLM bridge) and `@topic-thread/protocol` (constants + JSON Schema) under `packages/`; DSH now imports the core through a workspace dependency. 3 protocol tests added.
- `@topic-thread/cli`: `topic-thread route/search/timeline/get/neighbors/evidence/stats/scopes/import/doctor` over the shared SQLite graph; 3 tests.
- `@topic-thread/mcp`: stdio MCP server with 7 read-only tools, newline-delimited JSON-RPC, explicit scope support; 2 tests.
- Adapter packages: Claude Code (UserPromptSubmit auto-inject hook, skill, MCP wrapper; 2 tests), Codex (`.codex-plugin` manifest, skill, AGENTS snippet, MCP config; 2 tests), Hermes (skill + MCP config; 1 test), generic MCP (config example; 1 test). Non-DSH auto-update is not implemented; no Claude/Codex/Hermes CLI is available for live validation.
- Generic write path: `ingestTurn` in core, explicit judge bridge (`TOPIC_THREAD_JUDGE_BASE_URL` / `MODEL`), CLI `ingest`, and opt-in MCP `topic_ingest` (`--allow-write`). End-to-end tests use a mock judge endpoint; the MCP server stays read-only by default.
- Claude Code `Stop` hook: parses the main transcript, skips injected cards, ingests the last real turn, and judges it with the explicit endpoint; idempotent turn claim; synthetic test with a mock judge.

### Changed

- Public default judge is `judgeMode: dsh` (reuse the current DSH environment model); `local` is an explicit option.
- DSH public docs and tarball contents no longer include private session records or absolute user paths.

## Earlier history

- `dsh-topic-threads` 0.1.0: native DSH bundle with automatic pre-step injection, post-turn judge, 7 tools, commands and a sidebar panel. 29 tests.
- Upstream `topic-threads` 0.3.0 (MIT): Python CLI, MCP server, hooks, skills and web panel; preserved under `legacy/python/`.
