# Host support

This matrix is deliberately honest: automatic injection/update is only promised where the host exposes a usable pre-prompt and turn-end hook. Tool access via MCP is available wherever the host can start a stdio MCP server, but that is not automatic injection.

| Host | Adapter | Status | Automatic inject | Automatic update | Tools | Panel |
|---|---|---|---|---|---|---|
| DeepSeek Harness (DSH) | `integrations/dsh` | **Pre-release, working** | Yes (`agent/pre-step`) | Yes (`session/event` turn end) | 7 native tools + commands | Yes (sidebar) |
| Claude Code | `integrations/claude-code` | Planned (Phase 3) | Yes when plugin hooks are enabled (`UserPromptSubmit`) | Yes via `Stop` hook | MCP | CLI/terminal |
| Codex | `integrations/codex` | Planned (Phase 3) | To confirm against the installed Codex plugin/hook API | Via MCP write tool or plugin hook | MCP | CLI/terminal |
| Hermes | `integrations/hermes` | Planned (Phase 3) | To confirm against Hermes plugin/hook API | To confirm | MCP | CLI/terminal |
| Cursor, Cline, Continue, Windsurf, Claude Desktop, OpenCode, Gemini CLI, other MCP clients | `integrations/generic-mcp` | Planned (Phase 3) | No | Via explicit MCP write tool | MCP | CLI/terminal |

## What already exists

- **DSH**: native bundle with a sidebar panel, seven read-only tools, `/topic*` commands, automatic pre-step injection and background judge. The package is `dsh-topic-threads` under `integrations/dsh`; current tests: 29. It uses the extracted `@topic-thread/core` and `@topic-thread/protocol`.
- **Node shared core/protocol/CLI/MCP**: available pre-release in `packages/`; 3 protocol + 3 CLI + 2 MCP tests. The stdio MCP server exposes the seven read-only tools; a generic MCP client can use it now (pass an explicit scope when the database has several).
- **Host adapters**: Claude Code, Codex, Hermes and generic-MCP adapter directories are still planned (Phase 3). Do not install those placeholders yet.
- **Upstream Python source**: `legacy/python` contains the original `topic-threads` v0.3.0 MCP server, CLI, hook examples for DSH/Claude and skills. It is a reference for parity, not the runtime for the Node core.

## Planned adapter mechanisms

### Claude Code

A Claude Code plugin under `integrations/claude-code`:

- plugin metadata and install/uninstall notes;
- hooks for pre-prompt injection and end-of-turn update;
- a skill so the model knows when to use topic tools;
- MCP config for the shared tools;
- a smoke test/fixture.

Exact manifest/hook fields must be verified against the current Claude Code version before claiming automatic support.

### Codex

- A portable skill (`skills/topic-thread`) and a concise `AGENTS.md` snippet.
- MCP server config.
- If the installed Codex version supports plugins/hooks with a prompt hook, add a plugin manifest and enable auto-injection; otherwise the adapter is tool-based only. Do not document auto-injection until tested.

### Hermes

- A Hermes plugin/hook integration if the current plugin API supports it.
- The portable skill + MCP config as the fallback.
- Verify against the installed Hermes version; no untested claim.

### Generic MCP

Config snippets for stdio MCP clients. The server is read-only by default; a write/ingest tool must be explicitly enabled. No auto-injection is possible for hosts without a prompt hook.

## Testing an adapter

Every adapter needs:

1. a synthetic fixture that exercises pre/update/tool paths that the host supports;
2. a documented install and uninstall step;
3. a host-version note;
4. no private session data in fixtures or logs;
5. an honest row here.

See [adapter-contract.md](adapter-contract.md).
