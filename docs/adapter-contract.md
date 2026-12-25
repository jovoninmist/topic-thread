# Adapter contract

Host adapters are thin. The shared core owns graph storage, routing, evidence, extraction, judge merging and transcript semantics. An adapter owns only host integration.

## Adapter responsibilities

An adapter must provide:

1. **Host identity** — `dsh`, `claude`, `codex`, `hermes`, etc.; scope prefix `<host>:<sessionId>`.
2. **Session lifecycle** — detect the current session and conversation boundary.
3. **Message capture** — pass only real user/assistant turns to the core; exclude injected cards, tool output, system messages and aborted turns.
4. **Pre-prompt injection** (if the host supports a prompt hook) — call the core router, inject 1–2 topic cards before the model step.
5. **Turn-end update** (if the host supports a stop hook) — hand the completed turn to the core judge; record status.
6. **Judge bridge** — use the host/environment model where possible; otherwise an explicitly configured OpenAI-compatible provider. Never hard-code a localhost model.
7. **Tools / commands** — expose the same names and semantics as the shared protocol; read-only by default.
8. **Packaging and install/uninstall docs** — a manifest for the host, version requirements, an example config.

An adapter must not:

- create its own nodes/edges/messages schema or duplicate graph logic;
- claim automatic injection without a real prompt hook;
- store API keys in the database or repo;
- ingest its own injected cards as user messages.

## Host contract test checklist

- Synthetic turn in → correct pre-card out (for hosts with a prompt hook).
- Turn end → graph updated once; repeated turn idempotent.
- Invalid/no judge → messages stored, graph unchanged.
- Tool calls: `topic_route`, `topic_evidence`, `topic_stats`.
- Uninstall leaves the database intact; scope data isolated.
- No private data in test fixtures or logs.

## Current status

- DSH implements the contract natively in `integrations/dsh`.
- Claude Code has pre-release auto-inject and Stop auto-update hooks (synthetic tests; explicit judge endpoint), skill and optional MCP.
- Codex/Hermes have pre-release skill + MCP configs; generic MCP has a config example. None is live-validated against its host CLI yet.
- A generic opt-in write path is available: CLI `ingest` and MCP `topic_ingest` (`--allow-write`) with an explicit judge endpoint. It is not yet wired to a Claude Stop hook or a host's environment model.
