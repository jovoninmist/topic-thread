# @topic-thread/cli

Local CLI for Topic Thread. It reads the shared SQLite graph and never calls a model.

```bash
node packages/cli/bin/topic-thread.js scopes
node packages/cli/bin/topic-thread.js stats --db ~/.topic-thread/graph.db
node packages/cli/bin/topic-thread.js route "what did we decide about the rollout?" --scope dsh:<sessionId>
node packages/cli/bin/topic-thread.js evidence T1 --scope dsh:<sessionId>
```

Default database: `$TOPIC_THREAD_DB_PATH`, then `$TOPIC_THREAD_DB`, then `~/.topic-thread/graph.db`. The DSH adapter's existing database can be used with `--db "$DSH_HOME/storages/topic-threads/graph.db"`.

Commands: `route`, `search`, `timeline`, `get`, `neighbors`, `evidence`, `stats`, `scopes`, `import`, `ingest`, `doctor`. Run `--help` for options.

`ingest` stores one completed turn and runs the judge:

```bash
TOPIC_THREAD_JUDGE_BASE_URL=http://127.0.0.1:8080/v1 \
TOPIC_THREAD_JUDGE_MODEL=local-model \
node packages/cli/bin/topic-thread.js ingest --scope codex:<session> --turn 1 \
  --user "we decided to launch Friday at 10%" --assistant "Agreed."
```

It requires an explicit judge endpoint (no DSH environment-model bridge here). It writes messages + graph; `--turn` is idempotent via the judge table.

`--scope` is required when the database has multiple scopes. In a normal host adapter the scope is passed by the adapter; this CLI is a troubleshooting/integration tool, not an auto-injecting host.

Status: pre-release. Not published yet. The upstream Python CLI is in `legacy/python/` and uses different command names/options.
