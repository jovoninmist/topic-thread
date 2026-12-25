# Claude Code adapter

**Status: pre-release; not published.** The hook is smoke-tested with a synthetic UserPromptSubmit payload; the Claude Code CLI is not installed on this machine, so end-to-end plugin loading has not been verified.

## What this provides

- `UserPromptSubmit` hook: reads `session_id`/`prompt` from stdin, routes the prompt against scope `claude:<session_id>`, and prints a topic card. Claude Code adds stdout to the prompt context.
- `skills/topic-thread/SKILL.md`: guidance for when to use topic memory.
- `.mcp.json`: optional MCP server (`mcp-server.mjs`) exposing the seven read-only tools. Use `TOPIC_THREAD_SCOPE` if you need a fixed scope; otherwise pass `scope` on each tool call.
- `.claude-plugin/plugin.json`: plugin metadata following the installed Claude plugin manifest shape.

## Before use

1. Run `pnpm install` at the repository root so the workspace `@topic-thread/core` and `@topic-thread/mcp` links exist.
2. Set `TOPIC_THREAD_DB_PATH` to the SQLite database to use (default `~/.topic-thread/graph.db`). The DSH DB can be used too, but scopes are host-prefixed.
3. Install this directory as a local Claude Code plugin (use the Claude Code plugin/marketplace flow for your version). The plugin root must contain `.claude-plugin/`, `hooks/`, `skills/`, and `.mcp.json`.
4. The hook needs graph data for the `claude:<session_id>` scope. This pre-release does **not** include automatic post-turn ingestion/judging for Claude; use the CLI `import`/a future ingest step, or share a pre-built graph. Without data for that scope, injection is silent.

## Known limits

- Automatic **injection** is implemented for the prompt path; automatic **update** (a Stop hook) is not in this release.
- No short-follow-up fallback on Claude hook input yet (the hook routes the current prompt only).
- The Claude Code CLI is not available here, so plugin loading and the `${CLAUDE_PLUGIN_ROOT}` expansion have not been run end-to-end.
- Not published; no marketplace submission.
