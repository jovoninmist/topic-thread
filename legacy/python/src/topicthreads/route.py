"""Question -> 1-2 topic cards (+ optional date/timeline) context builder.

This is the "C route" used in the evaluation: TF-IDF topic ranking + date
routing + node details (evidence quotes).
"""
from __future__ import annotations

import re
from typing import Any

from .score import idf_table, overlap_score, toks
from .store import load_graph, load_messages

TYPE_CN = {"event": "事件", "fact": "事实", "decision": "决定", "topic": "话题"}

_ISO_DATE_RE = re.compile(r"(?:20\d{2})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})")
_DATE_RE = re.compile(r"(\d{1,2})\s*[月/\-]\s*(\d{1,2})")


def _fmt_node(n: dict[str, Any], prefix: str = "- ", with_detail: bool = True) -> str:
    t = TYPE_CN.get(n.get("type", ""), n.get("type", ""))
    s = f"{prefix}[{t}] {n.get('label','')}（{n.get('time','')}）：{n.get('summary','')}"
    if with_detail and n.get("detail"):
        s += f"；详情：{n['detail']}"
    return s


def _node_text(n: dict[str, Any]) -> str:
    return f"{n.get('label','')} {n.get('summary','')} {n.get('detail','')}"


def detect_date(question: str) -> str | None:
    q = question or ""
    m = _ISO_DATE_RE.search(q) or _DATE_RE.search(q)
    if not m:
        return None
    mm, dd = int(m.group(1)), int(m.group(2))
    if 1 <= mm <= 12 and 1 <= dd <= 31:
        return f"{mm:02d}-{dd:02d}"
    return None


def route_topics(graph: dict[str, Any], question: str, k: int = 2) -> list[dict[str, Any]]:
    """Rank topic nodes by TF-IDF overlap with the question."""
    nodes = graph.get("nodes", [])
    topics = [n for n in nodes if n.get("type") == "topic"]
    if not topics:
        return []
    docs = [set(toks(_node_text(t))) for t in topics]
    idf = idf_table(docs)
    qt = set(toks(question))
    scored = []
    for i, (t, d) in enumerate(zip(topics, docs)):
        scored.append((overlap_score(qt, d, idf), -i, t))
    scored.sort(reverse=True)
    return [t for s, _, t in scored[:k] if s > 0]


def build_context(
    db_path: str,
    question: str,
    scope: str | None = None,
    k: int = 2,
    budget: int = 18000,
    supplement: int = 3,
) -> dict[str, Any]:
    """Return {context, topics:[...], date, chars} for a question."""
    graph = load_graph(db_path, scope)
    nodes = graph.get("nodes", [])
    edges = graph.get("edges", [])
    nmap = {n["id"]: n for n in nodes}
    qt = set(toks(question))

    parts: list[str] = []
    seen: set[str] = set()
    date = detect_date(question)
    day_ids: set[str] = set()

    if date:
        day = [
            n
            for n in nodes
            if n.get("type") != "topic" and str(n.get("time", "")).startswith(date)
        ]
        if day:
            parts.append(f"【{date} 当日的节点】")
            for n in day:
                parts.append(_fmt_node(n))
                seen.add(n["id"])
                day_ids.add(n["id"])

    tops: list[dict[str, Any]] = []
    if day_ids:
        # date query: use the topics that this day's nodes belong to (not TF-IDF noise)
        cnt: dict[str, int] = {}
        for e in edges:
            if e.get("rel") == "属于" and e.get("s") in day_ids:
                t = e.get("t")
                if t in nmap and nmap[t].get("type") == "topic":
                    cnt[t] = cnt.get(t, 0) + 1
        top_ids = [t for t, _ in sorted(cnt.items(), key=lambda kv: (-kv[1], kv[0]))[:k]]
        tops = [nmap[t] for t in top_ids]
    if not tops:
        tops = route_topics(graph, question, k=k)

    fallback = None
    if not tops:
        # v0.2: no topic hit -> BM25 fallback over raw messages (if stored)
        try:
            msgs = load_messages(db_path, graph.get("scope") or scope or "")
        except Exception:
            msgs = []
        if msgs:
            docs = [set(toks(m.get("text", ""))) for m in msgs]
            idf = idf_table(docs)
            qt = set(toks(question))
            scored = sorted(
                ((overlap_score(qt, d, idf), i) for i, d in enumerate(docs)),
                reverse=True,
            )
            picked = [msgs[i] for sc, i in scored[:5] if sc > 0]
            if picked:
                parts.append("【原文证据（未命中话题，回退检索原始消息）】")
                for m in picked:
                    parts.append(
                        f"- [{m.get('tm','')}] {m.get('role','')}: {str(m.get('text',''))[:600]}"
                    )
                fallback = "messages"
    for t in tops:
        parts.append(f"■ 话题：{t['label']}（{t['time']}）\n   {t['summary']}")
        for e in edges:
            if e.get("rel") == "属于" and e.get("t") == t["id"]:
                c = nmap.get(e.get("s"))
                if c and c["id"] not in seen:
                    seen.add(c["id"])
                    parts.append("   " + _fmt_node(c))
        for e in edges:
            if e.get("rel") != "属于" and (e.get("s") == t["id"] or e.get("t") == t["id"]):
                o = nmap.get(e.get("t") if e.get("s") == t["id"] else e.get("s"))
                if o:
                    parts.append(f"   ↔ {e.get('rel')}：{o['label']}")

    # supplement: most relevant nodes not yet included
    rest = [n for n in nodes if n["id"] not in seen and n.get("type") != "topic"]
    rest.sort(
        key=lambda n: len(qt & set(toks(_node_text(n)))),
        reverse=True,
    )
    added = 0
    for n in rest:
        if added >= supplement:
            break
        if len(qt & set(toks(_node_text(n)))) <= 0:
            break
        parts.append(_fmt_node(n, prefix="- [补充] "))
        added += 1

    ctx = "\n".join(parts)[:budget]
    return {
        "context": ctx,
        "topics": [{"id": t["id"], "label": t["label"], "summary": t["summary"]} for t in tops],
        "date": date,
        "chars": len(ctx),
        "fallback": fallback,
    }
