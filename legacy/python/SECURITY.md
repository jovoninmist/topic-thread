# Security Policy

## Reporting a vulnerability

Please **do not** open a public issue for security problems.
Open a private security advisory on GitHub (Security → Advisories) or contact the maintainers privately.
We aim to acknowledge within 72 hours.

## Scope / threat model (v0.2.x)

- topic-threads is a **local, single-user** tool. There is no authentication layer.
- The HTTP panel binds **127.0.0.1** by default and renders all dynamic text HTML-escaped.
  Passing `--host 0.0.0.0` exposes the panel to your network **without auth** — only do that on trusted networks.
- `build` calls the LLM endpoint **you configure**; data is otherwise local (SQLite).
- Extracted fields are scanned for common secret patterns (`sk-…`, `Bearer …`, `password=…`, phone numbers)
  and replaced with `[脱敏]`, but this is best-effort — do not feed secrets to the builder.
- The MCP server is read-only.

## Supported versions

| Version | Supported |
|---|---|
| 0.2.x | ✅ |
| < 0.2 | ❌ |
