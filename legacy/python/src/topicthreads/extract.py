"""Agent-style extraction: thread messages -> topic nodes + edges via LLM.

Works with any OpenAI-compatible chat completions endpoint.
No third-party dependencies (urllib only).
"""
from __future__ import annotations

import json
import os
import re
import time
import urllib.request
from typing import Any, Callable

CHUNK = 40

PROMPT = """你是对话知识抽取器。下面是一段很长的多话题对话（编号 + 时间 + 说话人）。
请把它整理成「话题线」节点网。只输出 JSON（不要解释），结构：
{
 "nodes": [
   {"type":"topic|event|fact|decision",
    "label":"短名(<=20字，唯一)",
    "summary":"一句话(<=60字)",
    "detail":"关键数字/原文证据(<=120字，没有可空)",
    "time":"MM-DD 或 MM-DD HH:MM",
    "ev":"#{消息序号}"}
 ],
 "edges": [
   {"from":"节点label 或 话题label", "to":"节点label", "rel":"属于|因果|导致|支撑|相关"}
 ]
}
规则：
1) topic = 反复讨论的主题（如"发布计划""客户反馈"）；event=发生过的事；fact=确定的数字/事实；decision=做过的决定。
2) 每个 event/fact/decision 用 "属于" 连到一个 topic。
3) 最多 12 个 topic、25 个 event/fact/decision；跨话题只保留真正有关联的边（rel 用 因果/支撑/相关）。
4) detail 里绝不能放密码/token/密钥；不确定的时间可空；ev 用消息序号。
5) 只根据材料，不要编。
"""


def chunk_messages(msgs: list[dict[str, Any]], size: int = CHUNK) -> list[list[dict[str, Any]]]:
    return [msgs[i : i + size] for i in range(0, len(msgs), size)]


def _fmt(k: int, m: dict[str, Any]) -> str:
    who = "用户" if m.get("role") == "human" else "助手"
    return f"#{k} [{m.get('tm','')}] {who}: {m.get('text','')[:900]}"


def render_chunk(chunk: list[dict[str, Any]], start_idx: int) -> str:
    return "\n".join(_fmt(start_idx + i, m) for i, m in enumerate(chunk))


def call_llm(
    prompt: str,
    *,
    base_url: str | None = None,
    api_key: str | None = None,
    model: str | None = None,
    max_tokens: int = 3000,
    timeout: int = 120,
    retries: int = 2,
) -> str:
    base = (base_url or os.environ.get("OPENAI_BASE_URL") or "https://api.openai.com/v1").rstrip("/")
    key = api_key or os.environ.get("OPENAI_API_KEY", "")
    mdl = model or os.environ.get("TOPIC_THREADS_MODEL", "gpt-4o-mini")
    body = {
        "model": mdl,
        "temperature": 0,
        "max_tokens": max_tokens,
        "messages": [{"role": "user", "content": prompt}],
    }
    req = urllib.request.Request(
        f"{base}/chat/completions",
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}"},
    )
    for i in range(retries + 1):
        try:
            r = json.loads(urllib.request.urlopen(req, timeout=timeout).read())
            return (r["choices"][0]["message"]["content"] or "").strip()
        except Exception:
            if i == retries:
                raise
            time.sleep(2)


def _parse_json(text: str) -> dict[str, Any]:
    text = text.strip()
    if text.startswith("```"):
        text = re.sub(r"^```[a-zA-Z]*\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    try:
        return json.loads(text)
    except Exception:
        m = re.search(r"\{.*\}", text, re.S)
        if m:
            return json.loads(m.group(0))
        raise


_PREFIX = {"topic": "T", "event": "E", "fact": "F", "decision": "D"}


def _norm(s: str) -> str:
    return re.sub(r"\s+", "", (s or "").lower())


def _safe(v: Any, limit: int) -> str:
    """Scrub secrets then bound length (applied to every node/edge field)."""
    return _scrub(str(v if v is not None else "").strip())[:limit]


def build_graph(
    msgs: list[dict[str, Any]],
    llm: Callable[[str], str] | None = None,
    *,
    chunk_size: int = CHUNK,
    verbose: bool = False,
) -> dict[str, Any]:
    """Extract a graph from messages. llm(prompt)->str defaults to call_llm().

    v0.1.3:
    - node identity = (type, normalized label) — a Fact and a Topic with the
      same label stay separate.
    - repeated node in a later chunk is merged (latest summary/time/ev wins,
      the previous summary goes to ``history``) instead of being dropped.
    - every field is scrubbed (not just detail).
    """
    llm = llm or (lambda p: call_llm(p))
    nodes: dict[tuple[str, str], dict[str, Any]] = {}  # (type, norm label) -> node
    label_idx: dict[str, list[tuple[str, str]]] = {}
    edges: list[dict[str, Any]] = []
    counters: dict[str, int] = {}

    for ci, chunk in enumerate(chunk_messages(msgs, chunk_size)):
        start = ci * chunk_size
        prompt = PROMPT + "\n\n【对话片段】\n" + render_chunk(chunk, start + 1)
        try:
            out = _parse_json(llm(prompt))
        except Exception:
            continue
        for n in out.get("nodes", []):
            if not isinstance(n, dict):
                continue
            typ = str(n.get("type", "")).lower().strip()
            if typ not in _PREFIX:
                continue
            label = _safe(n.get("label", ""), 30).strip()
            if not label:
                continue
            key = (typ, _norm(label))
            if key in nodes:
                cur = nodes[key]
                new_summary = _safe(n.get("summary", ""), 200)
                new_detail = _safe(n.get("detail", ""), 200)
                new_time = _safe(n.get("time", ""), 11)
                new_ev = _safe(n.get("ev", ""), 100)
                if new_summary and new_summary != cur["summary"]:
                    cur.setdefault("history", []).append(
                        {"summary": cur["summary"], "time": cur["time"], "ev": cur["ev"]}
                    )
                    cur["summary"] = new_summary
                if new_time and new_time != cur["time"]:
                    cur["time"] = new_time
                if new_ev:
                    cur["ev"] = new_ev
                if new_detail and new_detail not in cur["detail"]:
                    cur["detail"] = (cur["detail"] + "；" + new_detail)[:400] if cur["detail"] else new_detail
                continue
            counters[typ] = counters.get(typ, 0) + 1
            nodes[key] = {
                "id": f"{_PREFIX[typ]}{counters[typ]}",
                "type": typ,
                "label": label,
                "short": label,
                "summary": _safe(n.get("summary", ""), 200),
                "detail": _safe(n.get("detail", ""), 200),
                "time": _safe(n.get("time", ""), 11),
                "ev": _safe(n.get("ev", ""), 100),
                "history": [],
            }
            label_idx.setdefault(_norm(label), []).append(key)

        def _resolve(lbl: Any) -> str | None:
            cands = label_idx.get(_norm(str(lbl)))
            if not cands:
                return None
            for k in cands:  # prefer the topic when labels collide across types
                if k[0] == "topic":
                    return nodes[k]["id"]
            return nodes[cands[0]]["id"]

        for e in out.get("edges", []):
            if not isinstance(e, dict):
                continue
            a, b = _resolve(e.get("from", "")), _resolve(e.get("to", ""))
            if not a or not b or a == b:
                continue
            edges.append(
                {
                    "s": a,
                    "t": b,
                    "rel": _safe(e.get("rel", "属于"), 20) or "属于",
                    "ev": _safe(e.get("ev", ""), 100),
                }
            )
        if verbose:
            print(f"chunk {ci+1}: nodes={len(nodes)} edges={len(edges)}")

    seen = set()
    ee = []
    for e in edges:
        k = (e["s"], e["t"], e["rel"])
        if k not in seen:
            seen.add(k)
            ee.append(e)
    return {"nodes": list(nodes.values()), "edges": ee}


_SECRET = re.compile(r"(sk-[a-zA-Z0-9]{10,}|Bearer\s+\S+|(token|secret|password|passwd)\s*[=:]\s*\S+|1[3-9]\d{9})", re.I)


def _scrub(s: str) -> str:
    return _SECRET.sub("[脱敏]", s or "")
