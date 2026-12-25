# Security Policy

## Supported versions

The project is pre-release. Security fixes are applied to the latest `main` branch.

## Reporting a vulnerability

Please do **not** open a public issue that includes credentials, a real conversation, or a database file.

Use GitHub's **Security → Report a vulnerability** (Security Advisory) for this repository, or contact the maintainers through the private channel listed on the repository profile. Include:

- a short description and impact;
- the host/version and adapter involved;
- a minimal reproduction with synthetic data;
- relevant logs with tokens and conversation content removed.

## Local data

Topic Thread stores conversation copies in a local SQLite database (default directory `0700`, file `0600`). Raw message copies are intentionally not redacted because evidence must point to original text; graph node fields receive best-effort redaction. Do not paste secrets into conversations and do not commit database files.

## Model calls

Routing and search are local. The judge calls the model configured in the host/environment; the adapter must not hard-code an endpoint or store API keys in the database. API keys supplied for a custom endpoint are read from environment variables only.

## Scope

This policy covers the code in this repository. Third-party hosts and model providers have their own security policies.
