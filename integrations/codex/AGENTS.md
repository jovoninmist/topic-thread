# Topic Thread

For questions about earlier decisions, facts, dates, or evidence in a long session, use the `topic-thread` MCP tools instead of guessing:

1. Call `topic_route` with the question.
2. If the answer depends on original wording, call `topic_evidence` with the node id.
3. Cite node ids/evidence. Say "not found in local memory" when the tools return no relevant data.
4. The tools are local and read-only; they never call a model.

When the database has multiple scopes, pass a `scope` argument (for example `codex:<session-id>`, `dsh:<session-id>`, `claude:<session-id>`). Do not use another conversation's scope unless the user asks.
