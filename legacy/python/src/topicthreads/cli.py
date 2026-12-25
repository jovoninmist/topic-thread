"""topic-threads CLI: import-graph | build | route | panel | serve | stats | search | timeline."""
from __future__ import annotations

import argparse
import json
import os
import sys

from . import __version__
from .route import build_context
from .store import import_graph, load_graph, save_messages, search_nodes, stats, timeline

DEFAULT_DB = os.environ.get("TOPIC_THREADS_DB", "topic-threads.db")


def _db(args) -> str:
    return args.db or DEFAULT_DB


def main(argv=None):
    p = argparse.ArgumentParser(prog="topic-threads", description="Topic threads & node graph for long conversations")
    p.add_argument("--version", action="version", version=__version__)
    sub = p.add_subparsers(dest="cmd", required=True)

    s = sub.add_parser("import-graph", help="import a graph JSON (nodes/edges) into the sqlite DB")
    s.add_argument("graph")
    s.add_argument("--db", default=DEFAULT_DB)
    s.add_argument("--scope", required=True)
    s.set_defaults(fn=cmd_import)

    s = sub.add_parser("build", help="extract a graph from a conversation transcript (LLM)")
    s.add_argument("--input", "-i", required=True,
                   help="conversation file or dir: jsonl / md / Codex or Claude Code session file")
    s.add_argument("--format", default="auto", choices=["auto", "jsonl", "markdown", "codex", "claude-code"])
    s.add_argument("--db", default=DEFAULT_DB)
    s.add_argument("--scope", default="")
    s.add_argument("--model", default=os.environ.get("TOPIC_THREADS_MODEL", "gpt-4o-mini"))
    s.add_argument("--base-url", default=os.environ.get("OPENAI_BASE_URL", ""))
    s.add_argument("--api-key", default=os.environ.get("OPENAI_API_KEY", ""))
    s.set_defaults(fn=cmd_build)

    s = sub.add_parser("route", help="build the context for a question (1-2 topic cards)")
    s.add_argument("question")
    s.add_argument("--db", default=DEFAULT_DB)
    s.add_argument("--scope", default=None)
    s.add_argument("--k", type=int, default=2)
    s.add_argument("--json", action="store_true")
    s.set_defaults(fn=cmd_route)

    s = sub.add_parser("panel", help="serve the web panel")
    s.add_argument("--db", default=DEFAULT_DB)
    s.add_argument("--scope", default=None)
    s.add_argument("--host", default="127.0.0.1",
                   help="default 127.0.0.1 (local only); use 0.0.0.0 only if you understand the risk")
    s.add_argument("--port", type=int, default=8811)
    s.set_defaults(fn=cmd_panel)

    s = sub.add_parser("serve", help="MCP server (stdio by default)")
    s.add_argument("--db", default=DEFAULT_DB)
    s.add_argument("--scope", default=None)
    s.add_argument("--transport", default="stdio", choices=["stdio", "sse", "streamable-http"])
    s.add_argument("--host", default="127.0.0.1")
    s.add_argument("--port", type=int, default=8810)
    s.set_defaults(fn=cmd_serve)

    s = sub.add_parser("pre", help="pre-turn: print topic-card context to inject (no LLM)")
    s.add_argument("--text", required=True)
    s.add_argument("--thread", default="", help="session/thread id (scope=thread:<id>)")
    s.add_argument("--scope", default="")
    s.add_argument("--db", default=DEFAULT_DB)
    s.add_argument("--max-chars", type=int, default=2500)
    s.set_defaults(fn=cmd_pre)

    s = sub.add_parser("post", help="post-turn: save messages, judge topic, grow graph (1 small LLM call)")
    s.add_argument("--text", required=True)
    s.add_argument("--reply", default="")
    s.add_argument("--thread", default="")
    s.add_argument("--scope", default="")
    s.add_argument("--db", default=DEFAULT_DB)
    s.add_argument("--model", default="")
    s.add_argument("--base-url", default="")
    s.add_argument("--api-key", default="")
    s.set_defaults(fn=cmd_post)

    s = sub.add_parser("stats", help="node/edge stats")
    s.add_argument("--db", default=DEFAULT_DB)
    s.add_argument("--scope", default=None)
    s.set_defaults(fn=cmd_stats)

    s = sub.add_parser("search", help="search nodes")
    s.add_argument("query")
    s.add_argument("--db", default=DEFAULT_DB)
    s.add_argument("--scope", default=None)
    s.add_argument("--limit", type=int, default=10)
    s.set_defaults(fn=cmd_search)

    s = sub.add_parser("timeline", help="list nodes by date / range")
    s.add_argument("--db", default=DEFAULT_DB)
    s.add_argument("--scope", default=None)
    s.add_argument("--date", default="")
    s.add_argument("--start", default="")
    s.add_argument("--end", default="")
    s.set_defaults(fn=cmd_timeline)

    args = p.parse_args(argv)
    try:
        return args.fn(args)
    except ValueError as e:
        print(f"error: {e}", file=sys.stderr)
        raise SystemExit(2) from None


def cmd_import(args):
    g = json.load(open(args.graph, encoding="utf-8"))
    try:
        r = import_graph(_db(args), g, args.scope)
    except ValueError as e:
        print(f"error: {e}", file=sys.stderr)
        raise SystemExit(2) from None
    print(json.dumps(r, ensure_ascii=False))


def cmd_build(args):
    from pathlib import Path

    from .adapters import load_input
    from .extract import build_graph, call_llm

    try:
        msgs = load_input(args.input, args.format)
    except FileNotFoundError as e:
        print(f"error: {e}", file=sys.stderr)
        raise SystemExit(2) from None
    print(f"loaded {len(msgs)} messages from {args.input}", file=sys.stderr)
    if not msgs:
        print("error: no conversation messages found in input (check --format / file content)", file=sys.stderr)
        raise SystemExit(2)
    graph = build_graph(msgs, lambda pr: call_llm(pr, base_url=args.base_url or None, api_key=args.api_key or None, model=args.model))
    if not graph.get("nodes"):
        print("error: extraction produced 0 nodes (LLM failed / bad JSON?). DB left untouched.", file=sys.stderr)
        raise SystemExit(2)
    scope = args.scope or f"chat:{Path(args.input).stem}"
    try:
        r = import_graph(_db(args), graph, scope)
        save_messages(_db(args), scope, msgs)
    except ValueError as e:
        print(f"error: {e}", file=sys.stderr)
        raise SystemExit(2) from None
    print(json.dumps(r, ensure_ascii=False))


def cmd_route(args):
    r = build_context(_db(args), args.question, scope=args.scope, k=args.k)
    if args.json:
        print(json.dumps(r, ensure_ascii=False, indent=1))
    else:
        print(r["context"])


def cmd_panel(args):
    from .panel import serve

    if args.host == "0.0.0.0":
        print("warning: panel is unauthenticated; 0.0.0.0 exposes it to your LAN", file=sys.stderr)
    serve(_db(args), args.scope, args.host, args.port)


def cmd_serve(args):
    from .mcp_server import run_server

    run_server(_db(args), args.scope, args.transport, args.host, args.port)


def cmd_pre(args):
    from .autopilot import pre_turn

    out = pre_turn(_db(args), args.thread, args.text, max_chars=args.max_chars, scope=(args.scope or None) or None)
    if out:
        print(out)


def cmd_post(args):
    from .autopilot import post_turn

    r = post_turn(_db(args), args.thread, args.text, args.reply,
                  model=(args.model or None), base_url=(args.base_url or None),
                  api_key=(args.api_key or None), scope=(args.scope or None) or None)
    print(json.dumps(r, ensure_ascii=False))


def cmd_stats(args):
    print(json.dumps(stats(_db(args), args.scope), ensure_ascii=False, indent=1))


def cmd_search(args):
    print(json.dumps(search_nodes(_db(args), args.query, args.scope, args.limit), ensure_ascii=False, indent=1))


def cmd_timeline(args):
    print(json.dumps(timeline(_db(args), args.scope, args.date, args.start, args.end), ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
