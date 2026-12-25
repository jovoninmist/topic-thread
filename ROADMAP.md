# Roadmap

## Status

- **Phase 0 — repository skeleton** (done): monorepo root, DSH move, legacy Python import, GitHub files and CI.
- **Phase 1 — shared core + protocol** (done): `@topic-thread/core` and `@topic-thread/protocol` extracted; DSH uses the core; 29 DSH + 3 protocol tests pass.
- **Phase 2 — CLI + MCP** (done): Node `topic-thread` CLI and stdio MCP server (7 read-only tools); 3 CLI + 2 MCP tests.
- **Phase 3 — host adapters** (pre-release): Claude Code auto-inject + Stop auto-update hooks (synthetic tests; explicit judge endpoint), Codex plugin/skill/MCP config, Hermes skill/MCP config, generic-MCP config. No live Claude/Codex/Hermes CLI validation; Codex/Hermes auto-update not implemented.
- **Phase 4 — release** (not started): npm, GitHub Release, plugin marketplaces, docs site; live host verification and Codex/Hermes auto-update still needed.

## Host support targets

| Host | Planned integration | Auto inject | Auto update |
|---|---|---|---|
| DSH | native bundle | yes | yes |
| Claude Code | plugin hooks + skill + MCP | yes (when hooks are enabled) | yes (Stop hook) |
| Codex | skill/AGENTS + MCP; plugin if current Codex supports it | to be confirmed | MCP write/plugin hook |
| Hermes | plugin/hooks + skill + MCP | to be confirmed | to be confirmed |
| generic MCP hosts | MCP tools + skill | no | manual MCP write tool |

Auto-injection is only promised where a host provides a pre-prompt hook. See [docs/host-support.md](docs/host-support.md).

## Non-goals

- No hosted service or cloud sync in the first release.
- No shared multi-user server.
- No automatic injection for hosts without a prompt hook.
- No hidden telemetry.
