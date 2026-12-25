# Codex adapter

**Status: pre-release; not published / not host-validated.** The manifest matches the `.codex-plugin/plugin.json` shape found in the installed Codex plugin cache, but `codex` is not on PATH here, so plugin installation/loading has not been run end-to-end.

## What this provides

- `.codex-plugin/plugin.json` — Codex plugin metadata + skill.
- `skills/topic-thread/SKILL.md` — when to use the tools.
- `mcp-config.toml.example` — add the stdio MCP server to `~/.codex/config.toml`.
- `AGENTS.md` — optional short instruction block for a project/global AGENTS file.

## Installation (manual for now)

1. Run `pnpm install` at the repo root.
2. Add the `mcp-config.toml.example` block to your Codex config, replacing the paths.
3. Install this directory through your Codex version's local plugin/marketplace flow (the plugin directory is this `integrations/codex/` folder). If your Codex version has no local plugin flow, copy `skills/topic-thread/` into your Codex skills directory instead; the MCP tools still work from step 2.
4. Restart/reload Codex.

## Honest limits

- **No automatic prompt injection** is implemented or claimed for Codex. Use the MCP tools; whether a future Codex version exposes a prompt hook must be verified first.
- No automatic post-turn update: the MCP server is read-only. A graph must exist in the database for the chosen scope (via import/DSH/other host).
- If the database has multiple scopes, pass `scope` on tool calls or use `--scope` in the MCP config.
- Not published; no marketplace submission.
