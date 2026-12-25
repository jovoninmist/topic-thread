# Verification

- Environment: macOS, DSH `0.2.2-rc.3`, Node `v24.21.0`
- Checkout: this repository
- No local absolute paths or conversation contents are included in this file.

## Automated tests

```bash
node --test test/*.test.mjs
node --check index.js && node --check client.js
```

29 tests pass. A `npm pack` tarball (27 files, 55.5 kB) installed and imported cleanly in a temp directory, with no private session/path hits. Coverage includes:

- store: graph import/load, messages, evidence, scope labels, old topic-threads schema migration, empty-graph protection, idempotent message insert, timestamp repair
- route: topic/date routing, children and cross-topic relations, raw-message fallback
- extract: chunk merge, history, secret scrubbing, invalid/non-JSON model output
- judge: parse, merge/dedupe, invalid output never creates a topic, topic summary/history updates
- transcript: only real user messages and the final assistant text; injected/tool/system messages skipped
- settings: validation and persistence
- API: reads, settings write, judge connectivity test, validation errors
- runtime: `agent/pre-step` injection, short follow-up fallback, `turn/end` judge, invalid judge leaves the graph intact, topic-label update
- client: module self-registration and the three slot registrations

## Live DSH validation

On a DSH `0.2.2-rc.3` / Node `24.21.0` machine:

- The bundle installed with `install_bundle` returned `application: applied`.
- The seven model-facing tools were registered and callable in a live session.
- Background judge updates ran on several real conversations. `judged_turns` reached `done` for each tested scope.
- A real `agent/pre-step` injection was observed after a short follow-up: the session log contained a `user/message` with `source.kind` `plugin:dsh-topic-threads` and the injected `【历史话题卡】` card. This confirms the automatic retrieval path and the short-follow-up fallback.
- The judge used a local OpenAI-compatible endpoint for that live validation. The public default is now `judgeMode: dsh` (the current DSH environment model); that path is covered by the runtime test with a fake LLM stream, but has **not** been confirmed on a fresh real turn after reload.

## Known gaps before a public release

- Browser panel visual/UX and the authenticated same-origin API requests were not verified with browser automation. The client passed syntax, factory-execution and slot-registration smoke tests.
- `judgeMode: dsh` needs one live turn after a DSH reload/restart to confirm the current-environment model route and billing/usage behavior.
- `/topic-backfill` was not run on a very long conversation; the command performs many local judge calls and replaces that conversation's derived graph/messages, so it requires explicit user action.
- Historical DSH session bulk import is intentionally not implemented (current-conversation backfill plus old `topic-threads` DB import only).
- Multi-process SQLite writers are not stress-tested; DSH desktop single-process is the assumption.
- A packed-tarball clean install and a real browser check are release gates.

## Data / privacy

- The plugin's SQLite file is stored under `$DSH_HOME/storages/topic-threads/graph.db` (default directory `0700`, file `0600`).
- Graph node fields are best-effort scrubbed; raw message copies are not scrubbed because evidence needs the original text.
- The default judge uses the current DSH environment model route. Selecting `judgeMode: local` sends judge requests to the configured endpoint.
- This file intentionally contains no conversation IDs, user topics, or absolute user paths. The full private validation record stays outside the published package.
