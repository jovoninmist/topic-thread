# @topic-thread/cli

Local CLI for Topic Thread. It reads the shared SQLite graph and never calls a model.

```bash
node packages/cli/bin/topic-thread.js scopes
node packages/cli/bin/topic-thread.js stats --db ~/.topic-thread/graph.db
node packages/cli/bin/topic-thread.js route "what did we decide about the rollout?" --scope dsh:<sessionId>
node packages/cli/bin/topic-thread.js evidence T1 --scope dsh:<sessionId>
```

Default database: `$TOPIC_THREAD_DB_PATH`, then `$TOPIC_THREAD_DB`, then `~/.topic-thread/graph.db`. The DSH adapter's existing database can be used with `--db "$DSH_HOME/storages/topic-threads/graph.db"`.

Commands: `route`, `search`, `timeline`, `get`, `neighbors`, `evidence`, `stats`, `scopes`, `import`, `doctor`. Run `--help` for options.

`--scope` is required when the database has multiple scopes. In a normal host adapter the scope is passed by the adapter; this CLI is a troubleshooting/integration tool, not an auto-injecting host.

Status: pre-release. Not published yet. The upstream Python CLI is in `legacy/python/` and uses different command names/options.
