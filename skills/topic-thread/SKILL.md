---
name: topic-thread
description: "Long-conversation topic memory: recall earlier decisions, facts, dates and evidence from a local topic graph. Use when the user refers to something said earlier or asks about prior decisions in a long session."
license: MIT
metadata:
  tags: [long-context, memory, knowledge-graph, topic-thread, recall, mcp]
---

# Topic Thread

Turn a long session into a local topic graph and inject only the relevant topic cards instead of stuffing the whole history into context.

## When to use

- The user asks what was decided earlier, a date, a number, or who was responsible.
- The session is long and prior decisions may be out of context.
- Use `topic_route` for a question, then verify with `topic_evidence` if the answer depends on original wording.

## Tools (MCP)

- `topic_route(question, k?)` → topic cards with evidence
- `topic_search(query)` / `topic_timeline(date)` / `topic_get(node_id)` / `topic_neighbors(node_id)` / `topic_evidence(node_id)` / `topic_stats()`

## Rules

- Only state what the topic card/evidence supports; say "not found in the local memory" otherwise.
- Cite node ids and evidence refs.
- Do not use memory as an excuse to ignore the current conversation.
- Do not paste secrets or private conversation content into public issues or logs.

## Status note

This skill becomes directly usable once the Node CLI/MCP server lands (Phase 2) and an adapter (Phase 3) is installed. The `integrations/dsh` bundle works today with its own native tools.
