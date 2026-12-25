# Legacy / upstream

`python/` is an unmodified import of the original **topic-threads v0.3.0** (Python/CLI/MCP) source, including:

- `src/topicthreads/` — core store/route/score/extract/autopilot, CLI, MCP server and web panel
- `tests/`, `benchmarks/`
- `skills/topic-threads/SKILL.md`
- `dsh/` — old DSH/Claude hook examples
- `README.md`, `README-DSH.md`, `LICENSE`, `pyproject.toml`

License: MIT, Copyright (c) 2026 topic-threads contributors. The original README and license are kept next to the source.

## Status

- Reference and provenance. It is not the runtime for the current shared adapters.
- The Node 24 core in `packages/core` is the canonical implementation (ADR 0002).
- The upstream CI workflow is not copied here; the root `.github/workflows/legacy-python.yml` runs the upstream tests for Python 3.10–3.12.
- Do not add private conversation data or new product features here.
- If you need a feature from this source, port it to the Node core and add a conformance test.

Upstream source was preserved from the user's original `topic-threads-0.3.0` package; no upstream Git metadata was included in that package.
