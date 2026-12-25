# Contributing

Thanks for helping improve topic-threads!

## Development setup

```bash
python -m venv .venv && . .venv/bin/activate
pip install -e ".[mcp]"
python -m unittest discover -s tests -v
```

## Guidelines

- Keep the core **std-lib only**; `mcp` stays an optional extra.
- Never call an LLM on the `route` / `panel` / MCP path (only `build` may).
- Never silently pick a scope when a DB has more than one — require `--scope`.
- Never replace a scope with an empty graph; never drop earlier values without keeping `history`.
- Scrub **all** extracted fields (label/summary/detail/ev/rel).
- Add a regression test for every bug fix (`tests/test_*.py`).
- Escape all dynamic text rendered into HTML.

## Pull requests

1. Fork, branch, write a focused change + test.
2. Ensure `python -m unittest discover -s tests` passes.
3. Describe the user-visible behaviour in the PR.
