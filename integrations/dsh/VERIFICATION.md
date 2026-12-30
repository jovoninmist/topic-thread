# Verification

- Environment: macOS, DSH `0.2.2-rc.3`, Node `v24.21.0`
- Checkout: this repository
- No local absolute paths or conversation contents are included in this file.

## Automated tests

```bash
node --test test/*.test.mjs
node --check index.js && node --check client.js
```

38 tests pass. A `npm pack` tarball (27 files, 55.5 kB) installed and imported cleanly in a temp directory, with no private session/path hits. Coverage includes:

- store: graph import/load, messages, evidence, scope labels, old topic-threads schema migration, empty-graph protection, idempotent message insert, timestamp repair
- route: topic/date routing, children and cross-topic relations, raw-message fallback
- extract: chunk merge, history, secret scrubbing, invalid/non-JSON model output
- judge: parse, merge/dedupe, invalid output never creates a topic, topic summary/history updates
- transcript: only real user messages and the final assistant text; injected/tool/system messages skipped
- settings: validation and persistence
- API: reads, settings write, judge connectivity test, validation errors
- runtime: `agent/pre-step` injection, short follow-up fallback, `turn/end` judge, invalid judge leaves the graph intact, topic-label update
- client: module self-registration and the three slot registrations; force layout settles without overlaps, links stay closer than non-links, and a fixed (dragged) node stays pinned; topic clusters get packed apart (intra-cluster distances are >1.5x smaller than inter-cluster distances on the test graph), and a single-cluster graph falls back to ordinary force layout; a 125-node two-cluster graph must converge to a finite bounded layout (regression for the 三台电脑 blank canvas); a 182-node three-cluster graph with 137 / 37 / 5 children must also settle (regression for the 阿呆工作复盘 blank canvas — the test fails without the per-node speed cap)
- llm: DSH judge turns reasoning off when supported, retries once with a bigger budget after max-tokens or empty text, and reports a useful error after the retry is also cut off
- store: `lastJudgeError` is cleared by a later successful judge turn

## Node-graph interaction validation

Validated against the running DSH Web UI through an authenticated headless Chrome session:

- a 53-node scope rendered as 7 topic clusters; zero node overlaps; intra-cluster average node distance 119.5 vs inter-cluster 458.9 (3.84x), packed bounding discs kept a 58 px minimum gap, bbox 785x835, prepare time about 17 ms
- wheel zoom changed the view around the pointer; the fit button restored the auto-fit view
- clicking a node opened its details; dragging moved the node and did not trigger selection
- dragging a topic anchor moved its whole cluster; switching to Timeline and back kept the moved layout and selection
- switching scope cleared the old graph in the same render, so the previous scope's node positions could not seed the new scope's cluster layout
- hiding details expanded the graph canvas from 872 to 1160 px; "显示详情" restored it and kept the selected node
- the hide/show choice is stored in `localStorage`
- the timeline is a time ruler (10 ticks for the 53-node scope) with 7 topic branches, 46 child nodes and tree connectors (trunk, one arm per child-time block, twig per stack); a 125-node scope rendered 27 ruler ticks, 2 topic roots, 123 children and 51 branch/trunk paths with no chip/tag elements
- all 7 topic dots of the 53-node timeline share one band (center y = 354); their labels took three collision-free lanes (translateY 0 / -26 / 26, zero overlaps); a temporary topic→topic `支撑` edge rendered as one dashed `tt-tl-topic-link` (computed stroke-dasharray `6px, 4px`) and was removed afterwards
- design pass: graph draws a soft teal convex-hull boundary behind each topic cluster (dims with selection/hover); hovering a node now spotlights its neighbourhood without waiting for a click; timeline ruler has day bands (12-26 / 12-27, 5 ticks each, time-only tick labels)
- reference-led design notes are in `docs/DESIGN-REFERENCES.zh.md` (Obsidian Graph View, Neo4j Bloom, force-graph, Mermaid Timeline, d3-force)
- Obsidian-style graph motion pass: label opacity fades in with zoom (leaf labels stay faint below ~0.62 and solid when focused), default `属于` links use the theme's neutral muted color while semantic relations keep color, focused links draw direction arrowheads, graph enters with a 420ms ease-out fade/scale (disabled for reduced motion), and the `↻ 重排` control re-heats the force simulation; after replay the canvas still painted (non-empty sampled pixels)
- visual audit pass (details in `docs/VISUAL-AUDIT.zh.md`): the embedded 话题 view hides the duplicate `tt-header` (`.tt-header` count 0, tab row starts at y=76), the graph has a 22px dot-grid background, identical summary/detail text renders once, and `timelineHint` now says 点击节点看详情. The sticky-ruler z-index fix was rechecked: 隐藏详情 stays clickable at scrollTop 480.
- trajectory-framework pass: the inner view switch is now a trajectory-style 32px toolbar (20px toggle buttons, 0.5px bottom rule, layer-1 background, refresh following 设置); legend and graph tools have `borderTopWidth: 0px` and opacity .58 at rest (hover/focus makes legend opacity 1). Zoom fit and the detail toggle use SVG icons (fit has no text; the eye toggle's innerText is empty, title/aria-label still 隐藏详情/显示详情); timeline details use the same `.tt-details` NodeDetails pane (width 288, 原文证据 present, active tab 时间线).
- conversation view: a `话题` tab joins `对话 / 轨迹`; with the session `优化主题图谱布局与侧栏` open it showed that session's own scope (10 nodes · 8 edges · 12 messages) with no scope selector, and switching to `AI工具调研与知识库归档` moved the chip/counts to that session (7 nodes · 6 edges · 14 messages). The view opts into the composer overlay (`data-conversation-composer-overlay`) and reserves `--dsh-composer-height`: canvas bottom 822 vs composer top 838. Switching to 轨迹 and back kept the view working; the sidebar page's scope selector still lists 19 options.
- clicking a timeline leaf now stays on the timeline: the active tab remains 时间线, scrollTop 480 is unchanged, the leaf gets a `tt-tl-on` ring and the right `tt-details` panel shows its evidence. Hiding the details panel and then clicking another leaf reopens the panel on that leaf and still stays on 时间线 (graph canvas never appears)
- the ruler is sticky while the tree scrolls and the wide 125-node ruler scrolls horizontally
- the 125-node "三台电脑的分工与协作方案" scope exposed a layout bug: its early 80-tick budget stopped during the force overshoot (coordinates ~1e16) and the canvas went blank. The fix runs each phase to the alpha minimum (budget derived from alphaDecay), accepts only finite layouts with a plausible span, and rolls back to the ordinary force layout on any violation; a 125-node unit test guards the regression
- a 182-node three-cluster scope (138 / 38 / 6, 179 edges) exposed a second blank canvas: the 137-link topic anchor reached ~4,000 px/tick on the first tick, both phases ran to the alpha minimum but the coordinates blew up to ~1e21, `sane()` rolled the layout back, and the ordinary warm start then also blew up (~1e20). `stepForceGraph` now caps each node's speed at `GRAPH_FORCE.maxSpeed = 120` per tick; the same scope (195 nodes after more messages, 192 edges) rendered its three clusters in the live 话题 → 节点图 view with no console errors. The new 182-node unit test fails on the pre-fix client and passes with the cap
- judge reliability: `deepseek-flash` had 50/97 failed judge turns (34 `judge returned no valid JSON object`, 17 `DSH LLM returned empty text`); the DSH judge now asks for reasoning `off` when the route supports it, defaults `judgeMaxTokens` to 1200 and retries once with a larger budget on max-tokens/empty text; `lastJudgeError` only shows a failure while it is the latest finished judge state

The layout references and trade-offs are recorded in `docs/LAYOUT.zh.md`.

These checks are manual/automation records; screenshots stay outside the published package.

## Live DSH validation

On a DSH `0.2.2-rc.3` / Node `24.21.0` machine:

- The bundle installed with `install_bundle` returned `application: applied`.
- The seven model-facing tools were registered and callable in a live session.
- Background judge updates ran on several real conversations. `judged_turns` reached `done` for each tested scope.
- A real `agent/pre-step` injection was observed after a short follow-up: the session log contained a `user/message` with `source.kind` `plugin:dsh-topic-threads` and the injected `【历史话题卡】` card. This confirms the automatic retrieval path and the short-follow-up fallback.
- The judge used a local OpenAI-compatible endpoint for that live validation. The public default is now `judgeMode: dsh` (the current DSH environment model); that path is covered by the runtime test with a fake LLM stream, but has **not** been confirmed on a fresh real turn after reload.

## Known gaps before a public release

- Browser panel visual/UX was validated in an authenticated headless Chrome session on the running DSH Web UI (see above); light/dark theme review and long-session stress remain to be checked.
- `judgeMode: dsh` needs one live turn after a DSH reload/restart to confirm the current-environment model route and billing/usage behavior.
- `/topic-backfill` was not run on a very long conversation; the command performs many local judge calls and replaces that conversation's derived graph/messages, so it requires explicit user action.
- Historical DSH session bulk import is intentionally not implemented (current-conversation backfill plus old `topic-threads` DB import only).
- Multi-process SQLite writers are not stress-tested; DSH desktop single-process is the assumption.
- A packed-tarball clean install remains a release gate (the authenticated browser check is captured above).

## Data / privacy

- The plugin's SQLite file is stored under `$DSH_HOME/storages/topic-threads/graph.db` (default directory `0700`, file `0600`).
- Graph node fields are best-effort scrubbed; raw message copies are not scrubbed because evidence needs the original text.
- The default judge uses the current DSH environment model route. Selecting `judgeMode: local` sends judge requests to the configured endpoint.
- This file intentionally contains no conversation IDs, user topics, or absolute user paths. The full private validation record stays outside the published package.
