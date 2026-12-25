# ADR 0002 — Single Node core; legacy Python; shared store

- Status: accepted (confirmed by the product owner, 2026-12-25)
- Date: 2026-12-25

## Context

There are two implementations: upstream `topic-threads` v0.3.0 in Python (CLI, MCP, hooks, skills, panel, benchmarks) and the validated DSH-native Node 24 bundle (29 tests, live session verification). Maintaining separate graph implementations would drift.

## Decision

- **Canonical core: Node 24.** Extract the DSH `lib/core` into `packages/core` (Phase 1).
- **Protocol:** `packages/protocol` owns types, JSON Schema, card format and migrations. Host adapters must not fork them.
- **Legacy Python:** preserve the full upstream source in `legacy/python/` with its MIT notice; keep upstream tests as a reference CI job. It is not the runtime for shared adapters.
- **Storage:** one local SQLite graph, planned default `~/.topic-thread/graph.db`, with scope prefixes `dsh:`, `claude:`, `codex:`, `hermes:`. Existing DSH DB at `$DSH_HOME/storages/topic-threads/graph.db` is not deleted; migrate or point `--db` at it. DSH may keep its own default path for compatibility.
- **Judge:** host-provided bridge; DSH defaults to `judgeMode: dsh` (current DSH environment model). `local` is explicit opt-in. No hard-coded localhost default.

## Alternatives considered

- Python as canonical core: would require DSH to depend on Python or maintain a second Node core. Rejected.
- Two first-class cores with a spec: more work and more drift. The upstream is kept as reference, not a peer runtime.

## Consequences

- Phase 2 must port CLI/MCP features from the Python upstream to Node.
- Adapters choose a model bridge; without one, only routing/search/evidence work.
- The shared DB path is a migration item; existing DSH data must not be lost.
