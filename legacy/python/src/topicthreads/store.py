"""SQLite storage for the topic graph (nodes / edges / scopes)."""
from __future__ import annotations

import json
import re
import sqlite3
import time
from pathlib import Path
from typing import Any

SCHEMA = """
CREATE TABLE IF NOT EXISTS nodes (
  scope   TEXT NOT NULL,
  id      TEXT NOT NULL,
  type    TEXT NOT NULL,
  label   TEXT NOT NULL,
  summary TEXT DEFAULT '',
  detail  TEXT DEFAULT '',
  time    TEXT DEFAULT '',
  ev      TEXT DEFAULT '',
  history TEXT DEFAULT '',
  PRIMARY KEY (scope, id)
);
CREATE TABLE IF NOT EXISTS edges (
  scope TEXT NOT NULL,
  src   TEXT NOT NULL,
  dst   TEXT NOT NULL,
  rel   TEXT NOT NULL,
  ev    TEXT DEFAULT '',
  PRIMARY KEY (scope, src, dst, rel)
);
CREATE TABLE IF NOT EXISTS meta (
  k TEXT PRIMARY KEY,
  v TEXT
);
CREATE TABLE IF NOT EXISTS messages (
  scope TEXT NOT NULL,
  idx   INTEGER NOT NULL,
  role  TEXT DEFAULT '',
  tm    TEXT DEFAULT '',
  text  TEXT DEFAULT '',
  PRIMARY KEY (scope, idx)
);
"""


def connect(db_path: str | Path) -> sqlite3.Connection:
    p = Path(db_path)
    p.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(str(p), timeout=30)
    con.row_factory = sqlite3.Row
    con.executescript(SCHEMA)
    # migrate pre-0.1.3 DBs (no history column yet)
    cols = {r[1] for r in con.execute("PRAGMA table_info(nodes)")}
    if "history" not in cols:
        con.execute("ALTER TABLE nodes ADD COLUMN history TEXT DEFAULT ''")
        con.commit()
    return con


def _node_row(n: dict[str, Any]) -> tuple:
    return (
        n.get("type", "topic"),
        n.get("label", n.get("id", "")),
        n.get("summary", ""),
        n.get("detail", ""),
        n.get("time", ""),
        n.get("ev", ""),
        n.get("history", "") if isinstance(n.get("history", ""), str) else json.dumps(n.get("history", []), ensure_ascii=False),
    )


def import_graph(
    db_path: str | Path,
    graph: dict[str, Any],
    scope: str,
    replace: bool = True,
) -> dict[str, int]:
    """Import a graph dict ({nodes:[...], edges:[{s,t,rel,ev}]}) into one scope.

    v0.1.3: refuses to replace a scope with an EMPTY graph (protects existing
    memory from an all-chunks-failed LLM run), and wraps writes in an explicit
    transaction so a failure never leaves a half-written scope.
    """
    nodes_in = [n for n in (graph.get("nodes") or []) if n.get("id")]
    if replace and not nodes_in:
        raise ValueError(
            "refusing to replace scope with an empty graph "
            "(LLM extraction probably failed; existing data kept)"
        )
    con = connect(db_path)
    cur = con.cursor()
    try:
        if replace:
            cur.execute("DELETE FROM nodes WHERE scope=?", (scope,))
            cur.execute("DELETE FROM edges WHERE scope=?", (scope,))
        nn = 0
        for n in nodes_in:
            cur.execute(
                "INSERT OR REPLACE INTO nodes(scope,id,type,label,summary,detail,time,ev,history) "
                "VALUES (?,?,?,?,?,?,?,?,?)",
                (scope, n["id"], *_node_row(n)),
            )
            nn += 1
        ne = 0
        for e in graph.get("edges", []):
            s = e.get("s") or e.get("src")
            t = e.get("t") or e.get("dst")
            if not s or not t:
                continue
            cur.execute(
                "INSERT OR REPLACE INTO edges(scope,src,dst,rel,ev) VALUES (?,?,?,?,?)",
                (scope, s, t, e.get("rel", "属于"), e.get("ev", "")),
            )
            ne += 1
        cur.execute(
            "INSERT OR REPLACE INTO meta(k,v) VALUES (?,?)",
            (f"updated:{scope}", str(int(time.time()))),
        )
        con.commit()
        return {"nodes": nn, "edges": ne}
    except Exception:
        con.rollback()
        raise
    finally:
        con.close()


def scopes(db_path: str | Path) -> list[dict[str, Any]]:
    con = connect(db_path)
    rows = con.execute(
        "SELECT scope, COUNT(*) AS n FROM nodes GROUP BY scope ORDER BY n DESC"
    ).fetchall()
    con.close()
    return [dict(r) for r in rows]


def load_graph(db_path: str | Path, scope: str | None = None) -> dict[str, Any]:
    """Load one scope's graph. If scope is omitted and the DB has >1 scope,
    raise ValueError (no silent "largest scope" pick — that mixes conversations).
    If the DB has a single scope, that one is used."""
    con = connect(db_path)
    try:
        if scope is None:
            rows = con.execute(
                "SELECT scope, COUNT(*) AS n FROM nodes GROUP BY scope ORDER BY n DESC"
            ).fetchall()
            if not rows:
                return {"scope": None, "nodes": [], "edges": []}
            if len(rows) > 1:
                names = ", ".join(r["scope"] for r in rows[:8])
                raise ValueError(
                    f"multiple scopes in this db ({names}"
                    + (" ..." if len(rows) > 8 else "")
                    + f"); pass --scope explicitly ({len(rows)} scopes)"
                )
            scope = rows[0]["scope"]
        nodes = con.execute("SELECT * FROM nodes WHERE scope=?", (scope,)).fetchall()
        edges = con.execute("SELECT * FROM edges WHERE scope=?", (scope,)).fetchall()
    finally:
        con.close()
    ns = [dict(r) for r in nodes]
    es = [{"s": r["src"], "t": r["dst"], "rel": r["rel"], "ev": r["ev"]} for r in edges]
    return {"scope": scope, "nodes": ns, "edges": es}


def stats(db_path: str | Path, scope: str | None = None) -> dict[str, Any]:
    if scope is None:
        sc = scopes(db_path)
        if len(sc) > 1:
            return {"scope": None, "scopes": sc, "hint": "multiple scopes: pass --scope"}
    g = load_graph(db_path, scope)
    ns = g["nodes"]
    by: dict[str, int] = {}
    for n in ns:
        by[n["type"]] = by.get(n["type"], 0) + 1
    return {
        "scope": g.get("scope"),
        "nodes": len(ns),
        "edges": len(g["edges"]),
        "by_type": by,
        "scopes": scopes(db_path),
    }


def get_node(db_path: str | Path, node_id: str, scope: str | None = None) -> dict[str, Any] | None:
    g = load_graph(db_path, scope)
    for n in g["nodes"]:
        if n["id"] == node_id:
            return n
    return None


def neighbors(
    db_path: str | Path,
    node_id: str,
    scope: str | None = None,
    depth: int = 1,
) -> dict[str, Any]:
    g = load_graph(db_path, scope)
    nmap = {n["id"]: n for n in g["nodes"]}
    adj: dict[str, list[dict[str, Any]]] = {}
    for e in g["edges"]:
        adj.setdefault(e["s"], []).append({"to": e["t"], "rel": e["rel"], "dir": "out"})
        adj.setdefault(e["t"], []).append({"to": e["s"], "rel": e["rel"], "dir": "in"})

    seen = {node_id}
    frontier = [node_id]
    out_edges: list[dict[str, Any]] = []
    for _ in range(max(1, depth)):
        nxt = []
        for u in frontier:
            for a in adj.get(u, []):
                v = a["to"]
                out_edges.append({"src": u, "dst": v, "rel": a["rel"]})
                if v not in seen and v in nmap:
                    seen.add(v)
                    nxt.append(v)
        frontier = nxt
    return {
        "node": nmap.get(node_id),
        "neighbors": [nmap[i] for i in seen if i != node_id and i in nmap],
        "edges": out_edges,
    }


def search_nodes(
    db_path: str | Path,
    query: str,
    scope: str | None = None,
    limit: int = 10,
) -> list[dict[str, Any]]:
    from .score import toks

    g = load_graph(db_path, scope)
    qt = set(toks(query))
    if not qt:
        return []
    scored = []
    for n in g["nodes"]:
        text = f"{n.get('label','')} {n.get('summary','')} {n.get('detail','')}"
        s = len(qt & set(toks(text)))
        if s:
            scored.append((s, n))
    scored.sort(key=lambda x: -x[0])
    return [n for _, n in scored[:limit]]


def timeline(
    db_path: str | Path,
    scope: str | None = None,
    date: str = "",
    start: str = "",
    end: str = "",
) -> list[dict[str, Any]]:
    g = load_graph(db_path, scope)
    out = []
    for n in g["nodes"]:
        if n["type"] == "topic":
            continue
        t = n.get("time", "")
        if date and not t.startswith(date):
            continue
        if start and t and t < start:
            continue
        if end and t and t > end:
            continue
        out.append(n)
    out.sort(key=lambda n: n.get("time", ""))
    return out


# ---------------------------------------------------------------------------
# Raw messages + evidence lookup (v0.2)
# ---------------------------------------------------------------------------

def save_messages(db_path: str | Path, scope: str, msgs: list[dict[str, Any]]) -> int:
    """Store the raw transcript (1-based idx matching `#N` in node.ev)."""
    con = connect(db_path)
    try:
        cur = con.cursor()
        cur.execute("DELETE FROM messages WHERE scope=?", (scope,))
        for i, m in enumerate(msgs, 1):
            cur.execute(
                "INSERT INTO messages(scope,idx,role,tm,text) VALUES (?,?,?,?,?)",
                (scope, i, str(m.get("role", "")), str(m.get("tm", "")), str(m.get("text", ""))),
            )
        con.commit()
        return len(msgs)
    except Exception:
        con.rollback()
        raise
    finally:
        con.close()


def load_messages(db_path: str | Path, scope: str) -> list[dict[str, Any]]:
    con = connect(db_path)
    rows = con.execute(
        "SELECT idx, role, tm, text FROM messages WHERE scope=? ORDER BY idx", (scope,)
    ).fetchall()
    con.close()
    return [dict(r) for r in rows]


def evidence_for_node(db_path: str | Path, node_id: str, scope: str | None = None) -> dict[str, Any]:
    """Return the original messages referenced by a node's `ev` (#N, #M...)."""
    g = load_graph(db_path, scope)
    sc = g.get("scope")
    n = next((x for x in g["nodes"] if x["id"] == node_id), None)
    if n is None:
        return {"error": "not found", "id": node_id, "scope": sc}
    ids = sorted({int(x) for x in re.findall(r"#(\d+)", str(n.get("ev", "")))})
    out: list[dict[str, Any]] = []
    if ids:
        con = connect(db_path)
        q = ",".join("?" * len(ids))
        rows = con.execute(
            f"SELECT idx, role, tm, text FROM messages WHERE scope=? AND idx IN ({q}) ORDER BY idx",
            (sc, *ids),
        ).fetchall()
        con.close()
        out = [dict(r) for r in rows]
    return {
        "node_id": node_id,
        "scope": sc,
        "ev": n.get("ev", ""),
        "messages": out,
        "found": len(out),
        "hint": "" if out else "no raw messages stored for this scope / no #idx in ev",
    }


def append_messages(db_path: str | Path, scope: str, msgs: list[dict[str, Any]]) -> list[int]:
    """Append messages (idx continues from MAX(idx)+1); returns new idx list."""
    con = connect(db_path)
    try:
        cur = con.cursor()
        row = cur.execute("SELECT COALESCE(MAX(idx),0) FROM messages WHERE scope=?", (scope,)).fetchone()
        nxt = int(row[0]) + 1
        idxs = []
        for m in msgs:
            cur.execute(
                "INSERT INTO messages(scope,idx,role,tm,text) VALUES (?,?,?,?,?)",
                (scope, nxt, str(m.get("role", "")), str(m.get("tm", "")), str(m.get("text", ""))),
            )
            idxs.append(nxt)
            nxt += 1
        con.commit()
        return idxs
    except Exception:
        con.rollback()
        raise
    finally:
        con.close()
