# Claude Code adapter

**Status: pre-release; not published.** The hooks are smoke-tested with synthetic transcripts/payloads and a mock judge HTTP endpoint. The Claude Code CLI is not installed on this machine, so end-to-end plugin loading has not been verified.

## What this provides

- `UserPromptSubmit` hook: reads `session_id`/`prompt` from stdin, routes the prompt against scope `claude:<session_id>`, and prints a topic card. Claude Code adds stdout to the prompt context.
- `Stop` hook: reads `transcript_path` from the hook input, extracts the last real user message and the final assistant text (skipping metadata/sidechain entries and injected topic cards), and calls the shared `ingestTurn` path. It requires an explicit judge endpoint (see below).
- `skills/topic-thread/SKILL.md`: guidance for when to use topic memory.
- `.mcp.json`: optional MCP server (`mcp-server.mjs`) exposing the seven read-only tools. Use `TOPIC_THREAD_SCOPE` if you need a fixed scope; otherwise pass `scope` on each tool call.
- `.claude-plugin/plugin.json`: plugin metadata following the installed Claude plugin manifest shape.

## Before use

1. Run `pnpm install` at the repository root so the workspace `@topic-thread/core` and `@topic-thread/mcp` links exist.
2. Set `TOPIC_THREAD_DB_PATH` to the SQLite database to use (default `~/.topic-thread/graph.db`). The DSH DB can be used too, but scopes are host-prefixed.
3. Install this directory as a local Claude Code plugin (use the Claude Code plugin/marketplace flow for your version). The plugin root must contain `.claude-plugin/`, `hooks/`, `skills/`, and `.mcp.json`.
4. For **Stop hook auto-update**, configure an explicit OpenAI-compatible judge endpoint:
   ```bash
   export TOPIC_THREAD_JUDGE_BASE_URL=http://127.0.0.1:8080/v1
   export TOPIC_THREAD_JUDGE_MODEL=your-model
   # optional: export TOPIC_THREAD_JUDGE_API_KEY=...
   ```
   Without an endpoint the Stop hook exits silently (no block) and does not create a graph. It does **not** use DSH's environment model or a hard-coded localhost default.
5. Injection uses `claude:<session_id>`; if the scope has no graph yet, injection is silent. After the first completed turn with the judge configured, the Stop hook populates it.

## Known limits

- Automatic **injection** (UserPromptSubmit) and **update** (Stop) are implemented and synthetically tested; neither has been run through a live Claude Code plugin load.
- The Stop hook's judge is an explicit OpenAI-compatible endpoint, not Claude's own model. A future adapter may use a host-model bridge if Claude Code exposes one to hooks.
- The Stop hook routes only the last real user message (no short-follow-up query from prior messages yet).
- The hook deliberately skips any user message containing the `【历史话题卡` marker so injected cards are not re-ingested as user turns.
- Not published; no marketplace submission.
