# Privacy

Topic Thread is local-first by design.

## What is stored

A local SQLite database contains:

- topic nodes and edges (summary/detail/time/evidence refs);
- raw message copies for evidence;
- scope metadata, settings and judged-turn status.

Default permissions: directory `0700`, database file `0600`. The database is never uploaded by the plugin. The DSH adapter currently stores at `$DSH_HOME/storages/topic-threads/graph.db`; the planned shared default is `~/.topic-thread/graph.db`.

## Redaction

- Graph node fields receive best-effort regex scrubbing (`sk-...`, `Bearer ...`, `token=...`, phone numbers, etc.).
- Raw message copies are **not** scrubbed, because evidence has to return to the original text. Do not paste secrets into conversations.
- Evidence/card output follows the access of the local agent; do not publish databases or screenshots with private content.

## Model calls

- Routing, search, timeline and evidence are local and do not call a model.
- The judge calls the model configured by the host/environment. DSH defaults to the current DSH environment model (`judgeMode: dsh`); `local` is an explicit OpenAI-compatible endpoint option.
- No hard-coded model endpoint. No API keys in the database. Custom endpoint keys come from environment variables only.
- No telemetry, analytics or hosted backend is included.

## What not to share

Do not post real conversations, session IDs, credentials, `.db` files or private verification records in issues, pull requests or screenshots. Use synthetic fixtures in `examples/synthetic-sessions/`.

## Sensitive data in legacy Python source

`legacy/python/` is upstream code; it contains no user conversation data. Do not add user data to it.
