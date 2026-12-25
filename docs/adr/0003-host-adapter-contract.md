# ADR 0003 — Thin host adapters

- Status: accepted
- Date: 2026-12-25

## Context

DSH, Claude Code, Codex and Hermes expose different hooks, tools and packaging. If each adapter owns graph/retrieval/judge logic, behavior and bugs diverge.

## Decision

Adapters implement only host lifecycle, message capture, pre/post hooks, tool registration, judge bridge and packaging. Shared code lives in `packages/core` and `packages/protocol`. MCP is the universal read-only tool surface; DSH may additionally expose native tools.

Auto-injection/update is claimed only when the host has a real prompt/turn-end hook and the adapter has a smoke test. Hosts without hooks get MCP tools and an explicit skill.

## Consequences

- Adapter PRs must follow `docs/adapter-contract.md`.
- Host capabilities are recorded honestly in `docs/host-support.md`.
- A generic MCP server can serve multiple hosts without per-host graph code.
