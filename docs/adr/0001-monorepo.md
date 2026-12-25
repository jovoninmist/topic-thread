# ADR 0001 — Monorepo for topic-thread

- Status: accepted (confirmed by the product owner, 2026-12-25)
- Date: 2026-12-25

## Context

The DSH native bundle was first built as a standalone repository (`projects/dsh-plugin`). The product now needs the original topic-thread source and common host implementations (DSH, Claude Code, Codex, Hermes, generic MCP) in one public project.

## Decision

- The public GitHub repository root is `products/topic-thread/projects/topic-thread/`.
- Local product metadata (`product.yaml`, `PRODUCT.md`) stays in the product folder and is not part of the public repo.
- The existing DSH repo history is moved to the monorepo root; its bundle moves to `integrations/dsh/` via `git mv`, preserving history.
- Host-neutral packages live in `packages/`; host-specific integrations live in `integrations/`.

## Consequences

- One CI/release/version surface.
- The DSH profile link resolves through the workspace symlink to `projects/topic-thread/integrations/dsh`.
- Upstream Python source moves to `legacy/python/` for provenance, not runtime.
