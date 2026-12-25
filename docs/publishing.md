# Publishing

> Status: not published. No npm release, GitHub Release, marketplace PR or push has been performed.

## Before publishing

1. **Public repository** — add `repository`, `homepage` and `bugs` to package manifests; confirm the owner/module path.
2. **Versioning** — set package versions and tag `vX.Y.Z`; tag release triggers `.github/workflows/release.yml` for DSH bundle artifacts. npm publication is not automated yet.
3. **Clean install** — install from a tarball in a fresh DSH profile and verify tools/API/panel; for other adapters, test on a clean host profile.
4. **Live judge** — confirm the default `judgeMode: dsh` on a fresh real turn after reload; test the optional local endpoint if enabled.
5. **Visual check** — browser panel, sidebar, search, evidence, settings; verify same-origin requests under DSH Web authentication.
6. **Marketplace paths**:
   - DSH: the community market catalog is the curated `awesome-dsh-plugin/awesome-dsh-plugin` registry (the `dsh-market` app's README says to PR the registry, not the market app).
   - Claude Code / Codex / Hermes: use the current plugin/extension catalog for each host after the adapter is built and tested.
   - Generic MCP: provide copy-paste config in `integrations/generic-mcp`; no hosted service.
7. **npm names** — `dsh-topic-threads` was free at the time of the DSH cleanup; re-check all package names before publishing.
8. **Never include** — private `VERIFICATION.md`, user session IDs/titles, local absolute paths, the graph database, or credentials.

## Core package release order

The core/protocol/CLI/MCP packages are available pre-release (Phase 1–2). Publish shared packages (`@topic-thread/protocol`, `@topic-thread/core`, `@topic-thread/cli`, `@topic-thread/mcp`) before the DSH bundle, then update adapter dependency ranges. Do not publish a DSH tarball that requires an unpublished core. The DSH package currently declares `@topic-thread/core` as `workspace:*`; use `pnpm pack`/release flow and publish core first.

## Marketplace listing

A listing entry should include: name, one-line description, repository/npm source, supported hosts and versions, license, and honest automation support. Use synthetic screenshots only.
