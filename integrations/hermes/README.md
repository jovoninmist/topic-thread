# Hermes adapter

**Status: pre-release; not published / not host-validated.** Hermes is a legacy local agent environment; its MCP format was inspected on this machine (`mcp_servers` in `~/.hermes/config.yaml`). The Hermes CLI is not on PATH here, so a live Hermes tool call has not been run.

## What this provides

- `skills/topic-thread/SKILL.md` — portable skill for when to use the topic tools.
- `mcp-config.yaml.example` — a `mcp_servers.topic-thread` block for `~/.hermes/config.yaml`.
- No Hermes desktop plugin is required for the tool path.

## Installation (manual for now)

1. Run `pnpm install` at the repo root.
2. Copy/merge `mcp-config.yaml.example` into `~/.hermes/config.yaml`, replacing the absolute paths and (optionally) the scope.
3. Copy `skills/topic-thread/` into `~/.hermes/skills/topic-thread/`.
4. Restart Hermes or run `/reload-mcp` to discover the seven read-only tools.

## Honest limits

- Tool-based only: no automatic prompt injection/update is claimed for Hermes in this release.
- The MCP server is read-only; a graph must already exist for the chosen scope.
- The current `hermes` CLI is not on PATH; manifest/config tests pass but no live Hermes call has been verified.
- Not published; no marketplace submission.
