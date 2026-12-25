# Claude Code adapter

**Status: planned for Phase 3 — not installable yet.**

Planned integration:

- Claude Code plugin manifest and install/uninstall notes
- pre-prompt hook to inject 1–2 topic cards
- end-of-turn hook to ingest the real turn and run the judge
- portable skill (`skills/topic-thread/SKILL.md`) for when to use the tools
- MCP config for the shared tool surface

The upstream Python source in `legacy/python/dsh/hooks.claude.json` and `legacy/python/skills/` is a reference only. The Node implementation will use the shared core/CLI/MCP and be verified against the currently installed Claude Code version.

Do not copy files from this directory yet. See [docs/host-support.md](../../docs/host-support.md).
