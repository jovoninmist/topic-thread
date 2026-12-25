# Contributing

Thanks for considering a contribution.

## Development setup

- Node.js >= 24
- pnpm 11 (`corepack enable` is fine)

```bash
pnpm install
pnpm -r test
pnpm --filter dsh-topic-threads test
```

The DSH adapter lives in `integrations/dsh/`. Shared packages (`packages/core`, `packages/protocol`, `packages/cli`, `packages/mcp`) are being extracted in Phase 1–2.

## Ground rules

1. Keep host lifecycle code in `integrations/<host>/`; graph, routing, evidence, judge and storage logic belong in `packages/core`.
2. Do not commit real conversations, credentials, database files, or private `VERIFICATION.md` records. Use synthetic sessions under `examples/synthetic-sessions/` or temporary databases.
3. New host adapters must have an install/uninstall note, a smoke test, and an honest row in [docs/host-support.md](docs/host-support.md). Do not claim automatic injection where the host has no prompt hook.
4. Preserve the upstream MIT notice (`topic-threads contributors`).
5. Keep changes small and focused. Add a test for behavior changes.

## Commits and pull requests

- Conventional commits are preferred: `feat:`, `fix:`, `docs:`, `test:`, `chore:`.
- PR description should include: what changed, how it was tested, host/version, and any remaining limits.
- Do not force-push or rewrite `main`; large architectural changes should start as an issue or ADR under `docs/adr/`.

## Legacy Python source

`legacy/python/` is an imported copy of upstream `topic-threads` v0.3.0 for provenance and reference. Unless a change is explicitly about upstream parity, prefer the Node shared core. The original CI and tests are kept for reference.
