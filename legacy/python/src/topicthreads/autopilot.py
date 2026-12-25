"""Autopilot: per-turn pre context + post-turn graph maintenance.

All LLM use is via an OpenAI-compatible endpoint configured by env:
  OPENAI_BASE_URL / OPENAI_API_KEY / TOPIC_THREADS_JUDGE_MODEL (default deepseek-flash)
No LLM is called by `pre_turn` (pure local TF-IDF).
"""
from __future__ import annotations

import json
import os
import re
import time
from datetime import datetime
from typing import Any

from .extract import _scrub, _parse_json
from .route import build_context
from .store import append_messages, connect, load_graph

PRE_HEADER = "【历史话题卡｜自动检索，可能不相关，可忽略】"
PRE_FOOTER = "【/历史话题卡】"


def scope_for(thread_id: str) -> str:
    return f"thread:{thread_id}"


def _now_tm() -> str:
    return datetime.now().strftime("%m-%d %H:%M")


def _day() -> str:
    return datetime.now().strftime("%m-%d")


def _topics(g: dict[str, Any]) -> list[dict[str, Any]]:
    return [n for n in g["nodes"] if n.get("type") == "topic"]


def _next_id(g: dict[str, Any], typ: str) -> str:
    pref = {"topic": "T", "event": "E", "fact": "F", "decision": "D"}[typ]
    nums = [int(n["id"][1:]) for n in g["nodes"] if n["id"].startswith(pref) and n["id"][1:].isdigit()]
    return f"{pref}{(max(nums) + 1) if nums else 1}"


# ---------------------------------------------------------------------------
# PRE — no LLM
# ---------------------------------------------------------------------------

def pre_turn(db: str, thread_id: str, text: str, max_chars: int = 2500, *, scope: str | None = None) -> str:
    """Return a compact topic-card context to prepend, or ''."""
    text = (text or "").strip()
    if len(text) < 2 or text.startswith("/"):
        return ""
    scope = scope or scope_for(thread_id)
    try:
        g = load_graph(db, scope)
    except Exception:
        return ""
    if not g.get("nodes"):
        return ""
    try:
        r = build_context(db, text, scope=scope, k=2)
    except Exception:
        return ""
    ctx = (r.get("context") or "").strip()
    if not ctx:
        return ""
    if len(ctx) > max_chars:
        ctx = ctx[:max_chars]
    return f"{PRE_HEADER}\n{ctx}\n{PRE_FOOTER}"


# ---------------------------------------------------------------------------
# POST — one cheap LLM judge call, then write messages/nodes/edges
# ---------------------------------------------------------------------------

JUDGE_SYS = (
    "你是会话的话题判官。只输出一个 JSON 对象，不要解释。\n"
    'JSON 结构：{"topic_id":"T? 或 __new__", "new_label":"新话题短名<=12字(仅__new__时)", '
    '"new_summary":"一句话<=40字(仅__new__时)", "intent":"fact|decision|why|when|timeline|other", '
    '"has_decision":true/false, "decision_label":"<=16字或空", "has_fact":true/false, '
    '"fact_label":"<=16字或空", "confidence":0.0-1.0}\n'
    "规则：topic_id 只能从给定话题 id 里选，或写 __new__；不要编造不存在的 id。"
)


def _judge(thread_id: str, text: str, topics: list[dict[str, Any]], *, model: str | None = None,
           base_url: str | None = None, api_key: str | None = None) -> dict[str, Any]:
    from .extract import call_llm

    lines = [f"{t['id']}｜{t.get('label','')}｜{t.get('summary','')[:40]}" for t in topics[:60]]
    prompt = (
        JUDGE_SYS + "\n\n当前话题目录（id｜标题｜一句话）：\n" + ("\n".join(lines) if lines else "（无）")
        + f"\n\n用户这句话：{text[:800]}\n"
    )
    try:
        raw = call_llm(prompt, base_url=base_url, api_key=api_key,
                       model=model or os.environ.get("TOPIC_THREADS_JUDGE_MODEL", "deepseek-flash"),
                       max_tokens=300)
        d = _parse_json(raw)
        return d if isinstance(d, dict) else {}
    except Exception:
        return {}


def post_turn(db: str, thread_id: str, user_text: str, reply_text: str = "", *,
              model: str | None = None, base_url: str | None = None,
              api_key: str | None = None, scope: str | None = None) -> dict[str, Any]:
    """Append messages, classify the turn, and grow the graph (new topic/decision/fact)."""
    scope = scope or scope_for(thread_id)
    user_text = (user_text or "").strip()
    if not user_text:
        return {"ok": False, "error": "empty"}
    tm = _now_tm()
    idxs = append_messages(db, scope, [
        {"role": "human", "tm": tm, "text": user_text[:2000]},
        {"role": "ai", "tm": tm, "text": (reply_text or "")[:2000]},
    ])
    ui = idxs[0]

    g = load_graph(db, scope)
    topics = _topics(g)
    d = _judge(thread_id, user_text, topics, model=model, base_url=base_url, api_key=api_key)

    added: list[str] = []
    con = connect(db)
    try:
        cur = con.cursor()
        topic_ids = {t["id"] for t in topics}
        tid = str(d.get("topic_id") or "").strip()
        new_topic = tid not in topic_ids or tid == "__new__"
        if new_topic:
            tid = _next_id(g, "topic")
            label = _scrub(str(d.get("new_label") or "").strip())[:30] or _scrub(user_text)[:14]
            summary = _scrub(str(d.get("new_summary") or "").strip())[:200] or _scrub(user_text)[:60]
            cur.execute(
                "INSERT OR REPLACE INTO nodes(scope,id,type,label,summary,detail,time,ev,history) VALUES (?,?,?,?,?,?,?,?,?)",
                (scope, tid, "topic", label, summary, "", _day(), f"#{ui}", "[]"),
            )
            added.append(f"topic:{tid}:{label}")
            # refresh graph dict for id generation
            g = load_graph(db, scope)

        # decision / fact nodes (optional, from judge fields)
        for flag, lab_key, typ in (("has_decision", "decision_label", "decision"), ("has_fact", "fact_label", "fact")):
            if d.get(flag):
                label = _scrub(str(d.get(lab_key) or "").strip())[:30] or ("决定" if typ == "decision" else "事实")
                nid = _next_id(g, typ)
                cur.execute(
                    "INSERT OR REPLACE INTO nodes(scope,id,type,label,summary,detail,time,ev,history) VALUES (?,?,?,?,?,?,?,?,?)",
                    (scope, nid, typ, label, _scrub(user_text)[:120], _scrub(user_text)[:200], _day(), f"#{ui}", "[]"),
                )
                cur.execute(
                    "INSERT OR REPLACE INTO edges(scope,src,dst,rel,ev) VALUES (?,?,?,?,?)",
                    (scope, nid, tid, "属于", f"#{ui}"),
                )
                added.append(f"{typ}:{nid}:{label}")
                g = load_graph(db, scope)

        cur.execute("INSERT OR REPLACE INTO meta(k,v) VALUES (?,?)", (f"topic_autopilot:{thread_id}", str(int(time.time()))))
        con.commit()
    except Exception as e:  # noqa: BLE001
        con.rollback()
        return {"ok": False, "error": str(e)[:200], "msg_idx": ui}
    finally:
        con.close()
    return {"ok": True, "msg_idx": ui, "topic_id": tid, "added": added,
            "intent": d.get("intent"), "confidence": d.get("confidence")}
