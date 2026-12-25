# Host support

This matrix is deliberately honest: automatic injection/update is only promised where the host exposes a usable prompt/turn-end hook and the adapter has been tested. Tool access via MCP is available wherever the host can start a stdio MCP server, but that is not automatic injection.

## Current matrix (pre-release)

| Host | Adapter | Status | Auto inject | Auto update | Tools | Panel |
|---|---|---|---|---|---|---|
| DeepSeek Harness (DSH) | `integrations/dsh` | Working pre-release; 29 tests | Yes (`agent/pre-step`) | Yes (`session/event` turn end) | 7 native tools + commands | Sidebar |
| Claude Code | `integrations/claude-code` | Pre-release adapter; hook/manifest tests pass; **no live Claude CLI** | Yes via `UserPromptSubmit` hook (synthetic test) | Yes via `Stop` hook + explicit judge endpoint (synthetic test) | Optional MCP (explicit scope) | CLI/terminal |
| Codex | `integrations/codex` | Pre-release adapter; manifest/skill/config tests pass; **no live Codex CLI** | No | No | MCP | CLI/terminal |
| Hermes | `integrations/hermes` | Pre-release adapter; skill/config tests pass; **no live Hermes CLI** | No | No | MCP | CLI/terminal |
| Cursor, Cline, Continue, Windsurf, Claude Desktop, OpenCode, Gemini CLI, other MCP clients | `integrations/generic-mcp` | MCP server available; config example; no per-client runtime test | No | No | MCP | CLI/terminal |

## What exists

- **DSH**: native bundle with sidebar panel, seven read-only tools, `/topic*` commands, automatic pre-step injection and background judge. It uses `@topic-thread/core` and `@topic-thread/protocol`.
- **Shared packages**: `@topic-thread/protocol`, `@topic-thread/core` (includes `ingestTurn` + explicit judge bridge), `@topic-thread/cli` (route/search/timeline/get/neighbors/evidence/stats/scopes/import/ingest/doctor) and `@topic-thread/mcp` (stdio, 7 read-only tools, optional `topic_ingest` with `--allow-write`).
- **Claude Code adapter**: `.claude-plugin/plugin.json`, `hooks/hooks.json` + `UserPromptSubmit` hook (scope `claude:<session_id>`), skill, and optional `.mcp.json` wrapper. The hook reads `TOPIC_THREAD_DB_PATH` (default `~/.topic-thread/graph.db`).
- **Codex adapter**: `.codex-plugin/plugin.json` (matching the installed Codex plugin manifest shape), skill, `AGENTS.md` snippet, and `mcp-config.toml.example`.
- **Hermes adapter**: skill and `mcp-config.yaml.example` (`mcp_servers.topic-thread`).
- **generic MCP**: `mcp-config.example.json` for stdio clients.
- **Upstream Python source**: `legacy/python` contains the original MCP server, CLI, hook examples/skills for reference. It is not the runtime for the Node core.

## Important limits before calling an adapter "done"

- **No Claude Code / Codex / Hermes CLI is on PATH in this environment**, so host-level plugin loading and tool calls were not validated live. Manifest/config/hook smoke tests pass.
- **Claude has automatic injection and post-turn update**, but the Stop hook requires an explicit judge endpoint (`TOPIC_THREAD_JUDGE_BASE_URL` / `TOPIC_THREAD_JUDGE_MODEL`); it does not use DSH's environment model. **Codex/Hermes have no automatic post-turn update.** The MCP server is read-only by default; an explicit `--allow-write` enables `topic_ingest`, and the CLI has `ingest`. DSH's environment-model bridge is not used by non-DSH hosts.
- Claude hook currently routes the current prompt only (no transcript-based short follow-up fallback).
- Claude optional MCP tools need a scope; the MCP wrapper supports `TOPIC_THREAD_SCOPE` or a per-call `scope`. The auto-inject hook uses `claude:<session_id>`.
- Codex/Hermes/generic adapters are tool-based only; no auto-injection is claimed.
- Not published; no marketplace submission.

## Testing an adapter

Every adapter needs:

1. a synthetic fixture that exercises the pre/update/tool paths it claims;
2. a documented install and uninstall step;
3. a host-version note and a live-host validation result;
4. no private session data in fixtures or logs;
5. an honest row here.

See [adapter-contract.md](adapter-contract.md).
