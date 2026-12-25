# Changelog

## v0.3.0 — Autopilot (pre/post hooks)
- feat(autopilot): `topic-threads pre` (local, no LLM) / `topic-threads post` (1 small LLM judge call)
  - pre: 1–2 topic cards to inject (from the thread graph)
  - post: append messages, judge topic (`__new__` / existing), create topic/decision/fact nodes + `属于` edges
- feat(cli): `pre --text --thread` / `post --text --reply --thread`
- feat(dsh): `dsh/` install bundle — hook bridge (`dsh_hook.py`), hooks.json, skill, MCP example, README
- tests: +4 autopilot tests (24 total)

## v0.2.1 — Open-source beta (2026-12-23)
- security(panel): bind 127.0.0.1 by default; HTML-escape all rendered node text (XSS); dynamic date range from node times
- fix(scope): explicit `--scope` required when a DB holds >1 scope (no silent largest-scope pick); `stats` lists scopes
- feat(evidence): `messages` table stores the raw transcript; new MCP tool `topic_evidence(node_id)` returns original messages
- feat(route): raw-message BM25 fallback when no topic matches (`fallback: "messages"`)
- feat(input): a directory now loads **all** `*.jsonl` (mtime order) instead of only the newest
- deps(mcp): `mcp` moved back to an optional extra (`pip install "topic-threads[mcp]"`); pure CLI works without it
- docs: README rewritten for the open-source release; SECURITY.md, CONTRIBUTING.md, GitHub Actions CI
- clean: removed internal-only docs and neutralised demo/test fixtures

## v0.1.3 — Reliability (2026-12-23)
- fix(extract): node identity = (type, norm(label)) — a Fact and a Topic with same label no longer collide
- fix(extract): same-type repeated label merges (latest summary/time/ev wins; previous summary kept in `history`)
- fix(extract): scrub **all** fields (label/summary/detail/ev/rel), not just `detail`
- fix(store): refuse to replace a scope with an empty graph; explicit transaction + rollback on failure
- feat(store): `history` column (auto-migrates older DBs)
- feat(benchmarks): add `benchmarks/run_eval.py` (A linear / B BM25 RAG / C topic-net) + example questions
- test: +5 regression tests (15 total)

## v0.1.2 — Agent-agnostic
- universal transcript inputs (JSONL / Markdown / Claude Code / Codex CLI / newest-in-dir)
- skills/topic-threads/SKILL.md; mcp 1.x + 2.x compat; ISO date routing; CLI error handling

## v0.1.0
- initial POC: store/route/extract/mcp/panel/cli/tests
