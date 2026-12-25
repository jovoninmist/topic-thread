# Architecture

> Current state: Phase 3 pre-release — shared core/protocol, Node CLI and stdio MCP server are available. Adapter files exist for DSH (fully automatic), Claude Code (synthetic-tested auto-inject + Stop auto-update; explicit judge endpoint), Codex/Hermes/generic MCP (tool-based). No live Claude/Codex/Hermes CLI validation yet; Codex/Hermes auto-update is not implemented. 47 tests pass.

## Goals

Topic Thread gives coding agents durable, local, evidence-backed memory of a long session:

1. **Ingest** real user/assistant turns (not injected context, tool output or aborted turns).
2. **Build** a graph of topics, events, facts and decisions with edges and evidence.
3. **Route** a question to 1–2 topic cards, injected before the next model step.
4. **Update** the graph after a turn with a background judge.
5. **Stay local** — SQLite + local retrieval; only the judge calls a model.

## Layers

```text
┌──────────────────────────────────────────────────────────┐
│ Host adapters    integrations/dsh, claude-code, codex,   │
│                  hermes, generic-mcp                     │
│   host lifecycle · hooks · tools · skill · config        │
├──────────────────────────────────────────────────────────┤
│ Shared core      packages/core (available pre-release)   │
│   store · route · extract · judge · transcript           │
│   settings · LLM bridge                                  │
├──────────────────────────────────────────────────────────┤
│ Contract         packages/protocol (available)           │
│   node/edge/card/scope types · JSON Schema · migrations  │
└──────────────────────────────────────────────────────────┘
        CLI (available)   MCP server (available)
```

## Host lifecycle

```text
user message
   │
   ├─ host pre-prompt hook ──▶ build context from local graph (no model call)
   │                           inject topic card(s)
   │
   ├─ model answers
   │
   └─ turn end hook ─────────▶ store messages (idempotent)
                               judge call (host/environment model)
                               merge topic/facts/decisions
                               record judged_turns status
```

Hosts without a pre-prompt hook only get MCP tools: the agent calls `topic_route` itself. This is not called automatic injection.

## Key decisions

- **Single Node 24 core** with the Python upstream preserved in `legacy/python/`: see [ADR 0002](adr/0002-canonical-core.md).
- **Monorepo root**: see [ADR 0001](adr/0001-monorepo.md).
- **Host adapters are thin** and implement [the adapter contract](adapter-contract.md): see [ADR 0003](adr/0003-host-adapter-contract.md).
- **Default judge** follows the host environment model. `local` is an explicit opt-in to an OpenAI-compatible endpoint. No hard-coded `127.0.0.1:8080` default.
- **MCP** is the universal tool surface; DSH can also use native tools for a better UX. See [mcp.md](mcp.md).
- **Shared storage**: canonical local DB `~/.topic-thread/graph.db` with host-prefixed scopes; the existing DSH DB is preserved and can be migrated or used via `--db`. The DSH bundle currently uses its `$DSH_HOME/storages/topic-threads/graph.db` path.

## Package map

| Package / dir | Purpose | Status |
|---|---|---|
| `packages/protocol` | Schema and shared types; no host code | Available pre-release |
| `packages/core` | Graph store, routing, extraction, judge, transcript, settings | Available pre-release; used by DSH |
| `packages/cli` | `topic-thread` CLI for humans/agents without MCP (including explicit `ingest`) | Available pre-release |
| `packages/mcp` | stdio MCP server (7 read-only tools; `topic_ingest` with `--allow-write`) | Available pre-release |
| `integrations/dsh` | DSH native bundle: hooks, tools, commands, panel | Available pre-release |
| `integrations/claude-code` | Claude Code plugin: auto-inject + Stop update hooks + skill + optional MCP | Pre-release adapter (synthetic hook tests) |
| `integrations/codex` | Codex plugin manifest + skill + MCP config | Pre-release adapter (no live CLI) |
| `integrations/hermes` | Hermes skill + MCP config | Pre-release adapter (no live CLI) |
| `integrations/generic-mcp` | MCP config example | Server available; config test |
| `legacy/python` | Upstream Python/CLI/MCP source | Reference, MIT |

## Non-goals (v1)

- Hosted service, cloud sync, multi-user database.
- Automatic injection in hosts that have no pre-prompt hook.
- Storing secrets in the graph or database.
