# Publishing checklist

This repository is prepared for a first public release, but not yet published.

## Done in the pre-release cleanup

- Public `README.md` and `VERIFICATION.md` contain no conversation IDs, user topics, or absolute user paths.
- The full private validation record is kept outside this repository.
- The default judge is `judgeMode: dsh`: it reuses the current DSH environment model. `local` is an optional explicit switch to an OpenAI-compatible endpoint.
- Original MIT attribution is kept in `LICENSE` and the README.
- `package.json` is publishable: `private` removed, `publishConfig.access` set, author/keywords added.
- 29 tests pass; the package has no npm runtime dependencies.
- `npm view dsh-topic-threads` returned 404 at cleanup time (name appeared unused; re-check before publishing).
- `npm pack` produced 27 files (55.5 kB); a clean `npm install` from the tarball in a temp directory and `import('dsh-topic-threads')` succeeded; the tarball has no private session/path hits.

## Still required before / at submission

1. **Create the public repository** (GitHub; the local baseline is initialized in this project). Add `repository`, `homepage`, and `bugs` to `package.json` once the URL exists. A public repository or npm package is required as the install source.
2. **Verify the panel in a real browser** after a DSH restart: sidebar “话题记忆”, graph/timeline/search/evidence/settings, and the same-origin API requests under DSH Web authentication. This was not covered by browser automation.
3. **Live-test `judgeMode: dsh`** after the restart: open Topic threads settings → “测试判官”, or observe a fresh turn’s `judged_turns` row. The route is unit-tested with a fake LLM stream; a real default-mode turn still needs confirmation.
4. **Fresh DSH profile install from the package**: the tarball import is checked, but a new DSH profile should still install the tarball, enable it, and confirm tools/API/panel. The current DSH validation used a local link install.
5. **Publish**: `npm publish` (with the account’s own auth; no credentials are stored in this repository).
6. **Market listing**: per the dsh-market README, the market catalog comes from the curated `awesome-dsh-plugin/awesome-dsh-plugin` registry — open a PR there with one entry. Do not PR plugin entries against `dsh-market/dsh-market` itself.
7. Re-check `engines.dsh` against the DSH version the market is serving at submission time; this release was tested on `0.2.2-rc.3`.

## Do not ship

- The private validation record (it lives in the user’s local analysis workspace, not in this repository).
- The user’s SQLite graph DB (`$DSH_HOME/storages/topic-threads/graph.db`), which contains raw conversation text.
- Any local profile link, machine path, or session title.
