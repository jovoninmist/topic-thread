# @topic-thread/core

Host-neutral graph logic extracted from the DSH native bundle.

## Modules

- `store.js` — SQLite graph, messages, evidence, settings, judged turns
- `route.js` / `score.js` — local topic routing and TF-IDF scoring
- `extract.js` — build a graph from judge output (create/modify topics/nodes)
- `judge.js` — judge prompt and merge result
- `transcript.js` — real turns from a session event stream
- `settings.js` — defaults, validation, persistence
- `llm.js` — host/environment judge bridge and optional local endpoint
- `ingest.js` — generic one-turn ingest + judge helper
- `judge-provider.js` — explicit OpenAI-compatible judge bridge for CLI/MCP write paths
- `paths.js` — shared default database path
- `util.js` — formatting, redaction, dates, shared constants

Import with a subpath, for example:

```js
import { Store } from '@topic-thread/core/store.js';
import { buildContextForStore } from '@topic-thread/core/route.js';
```

The package has no host imports. Host lifecycle, hooks, tools and packaging stay in `integrations/*`.
Tests currently live in `integrations/dsh/test` and exercise these modules through the DSH adapter.

This package is not published yet. See the root `docs/architecture.md` and `ROADMAP.md`.
