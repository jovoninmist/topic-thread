# Data model

The graph is stored in one local SQLite database (WAL, busy timeout). The schema is compatible with upstream `topic-threads` v0.3.0 and the current DSH adapter; the extracted core/protocol will own migrations.

## Scope

A **scope** identifies one conversation:

- `dsh:<sessionId>` for DSH
- `claude:<sessionId>` for Claude Code
- `codex:<sessionId>` for Codex
- `hermes:<sessionId>` for Hermes

Scopes are isolated within the database. The planned shared default is `~/.topic-thread/graph.db`; the current DSH bundle uses `$DSH_HOME/storages/topic-threads/graph.db` unless overridden by `TOPIC_THREADS_DB_PATH`/`TOPIC_THREADS_DB`.

## Tables (current schema)

### `nodes`

| column | meaning |
|---|---|
| `scope`, `id` | primary key; ids use `T` (topic), `E` (event), `F` (fact), `D` (decision) prefixes |
| `type` | `topic` \| `event` \| `fact` \| `decision` |
| `label` | short human name; merge key within a type |
| `summary`, `detail` | concise card text and longer detail |
| `time` | normalized `MM-DD` or `MM-DD HH:MM` |
| `ev` | evidence indices into `messages.idx`, e.g. `#1,#2` |
| `history` | prior summaries for audit |

### `edges`

`scope`, `src`, `dst`, `rel`, `ev` — directed relation. Current relations: `属于`, `因果`, `导致`, `支撑`, `相关`.

### `messages`

`scope`, `idx`, `role`, `tm`, `text`, `src_id`, `turn`, `created_at` — the raw message copy used for evidence. `src_id` makes ingestion idempotent; `(scope, idx)` is the primary key.

### `meta`

Key/value metadata for a scope (label, topic ids, import/backfill markers).

### `settings`

Global key/value settings (auto-inject, auto-update, judge mode, limits). The DSH adapter exposes these through a form and `/topic-config`.

### `judged_turns`

`session_id`, `turn`, `status`, timestamps, error, model. One claimed row per `(session_id, turn)` prevents duplicate judge work. `status` is typically `pending`/`done`/`failed`/`skipped`.

## Card format

Injected context is a marked block (the exact header/footer is owned by the core; currently `【历史话题卡｜自动检索，可能不相关，可忽略】` ... `【/历史话题卡】`). Cards include the topic, summary, child facts/decisions, and evidence references. The DSH adapter records it as a `user/message` with `source.kind=plugin:dsh-topic-threads`; the post-turn ingest excludes that source so the card is not re-ingested.

## Evidence and privacy

Evidence points to raw messages. Node fields are best-effort redacted; raw message copies are not. Do not put secrets into conversations or commit the database. See [privacy.md](privacy.md).

## Schema ownership

The schema and SQLite implementation now live in `packages/core/store.js`. `packages/protocol` owns the node/edge/type/scope constants and the JSON Schema in `packages/protocol/schema/topic.schema.json`. No adapter may add its own node/edge tables.
