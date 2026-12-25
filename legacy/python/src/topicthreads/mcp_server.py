"""MCP server (stdio / streamable-http) exposing read-only topic tools."""
from __future__ import annotations

import json
from typing import Any

from .route import build_context
from .store import evidence_for_node, get_node, load_graph, neighbors, search_nodes, timeline


def _j(o: Any) -> str:
    return json.dumps(o, ensure_ascii=False)


def build_server(db_path: str, default_scope: str | None = None):
    try:  # mcp 1.x
        from mcp.server.fastmcp import FastMCP as _Server
    except ImportError:
        try:  # mcp 2.x (FastMCP renamed to MCPServer)
            from mcp.server.mcpserver import MCPServer as _Server
        except ImportError as e:  # pragma: no cover
            raise SystemExit(
                "MCP support needs the 'mcp' package: pip install mcp"
            ) from e

    mcp = _Server("topic-threads")

    def sc(scope: str) -> str | None:
        return scope or default_scope

    @mcp.tool()
    def topic_route(question: str, k: int = 2, scope: str = "") -> str:
        """Route a question to 1-2 topic cards (context text) from the topic graph."""
        r = build_context(db_path, question, scope=sc(scope), k=k)
        return _j({"topics": r["topics"], "date": r["date"], "context": r["context"]})

    @mcp.tool()
    def topic_get(node_id: str, scope: str = "") -> str:
        """Get one node (topic card / event / fact / decision) by id."""
        n = get_node(db_path, node_id, sc(scope))
        return _j(n or {"error": "not found", "id": node_id})

    @mcp.tool()
    def topic_neighbors(node_id: str, depth: int = 1, scope: str = "") -> str:
        """Get neighbors + edges of a node (depth 1-2)."""
        return _j(neighbors(db_path, node_id, sc(scope), depth=depth))

    @mcp.tool()
    def topic_timeline(date: str = "", start: str = "", end: str = "", scope: str = "") -> str:
        """List non-topic nodes by date (MM-DD) or range."""
        return _j(timeline(db_path, sc(scope), date=date, start=start, end=end))

    @mcp.tool()
    def topic_search(query: str, limit: int = 10, scope: str = "") -> str:
        """Keyword/TF-IDF search over nodes."""
        return _j(search_nodes(db_path, query, sc(scope), limit=limit))

    @mcp.tool()
    def topic_evidence(node_id: str, scope: str = "") -> str:
        """Original messages backing a node (via its #idx references)."""
        return _j(evidence_for_node(db_path, node_id, sc(scope)))

    return mcp


def run_server(
    db_path: str,
    scope: str | None = None,
    transport: str = "stdio",
    host: str = "127.0.0.1",
    port: int = 8810,
) -> None:
    mcp = build_server(db_path, scope)
    if transport == "stdio":
        mcp.run(transport="stdio")
        return
    # try streamable-http; older mcp versions only have 'sse'
    try:
        mcp.settings.host = host
        mcp.settings.port = port
    except Exception:
        pass
    for t in (transport, "streamable-http"):
        try:
            mcp.run(transport=t)
            return
        except Exception:
            continue
    mcp.run(transport="sse")
