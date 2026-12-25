#!/usr/bin/env python3
"""A/B/C benchmark for topic-threads (public, reproducible).

  A linear : last BUDGET chars of the transcript
  B rag    : BM25 over transcript chunks (top-k)
  C net    : topic card(s) built by topic-threads.route.build_context

Same model / same prompt shape / same char budget for all three.
Bring YOUR OWN transcript + golden questions; nothing private is included.

Usage:
  python benchmarks/run_eval.py \
    --input chat.jsonl --db .topic.db --scope chat:chat \
    --questions benchmarks/example_questions.jsonl \
    --base-url https://api.openai.com/v1 --api-key "$OPENAI_API_KEY" --model gpt-4o-mini

Golden JSONL schema (one per line):
  {"id":"q1","type":"fact|decision|event|cross|abstain|timeline",
   "q":"问题...", "need":[["keyword1","同义1"],["keyword2"]],   # all groups must hit (any alt)
   "any2":["a","b","c"], "abstain": false}

Requires: the transcript that was fed to `topic-threads build --input ... --db ...`.
"""
from __future__ import annotations

import argparse
import json
import math
import re
import sys
import time
import urllib.request
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
from topicthreads.adapters import load_input  # noqa: E402
from topicthreads.route import build_context  # noqa: E402
from topicthreads.score import toks  # noqa: E402

ABSTAIN = ["不知道", "未提及", "没有提到", "没有说", "没说", "未说明", "无法确定", "无法判断",
           "没有相关", "未提供", "没有提供", "不清楚", "没提", "无相关信息", "没有该信息", "没有信息", "未记录"]

SYS = ("你是公司内部知识助理。只依据【上下文】里出现过的内容回答，用中文，尽量简短、直接。"
       "如果【上下文】没有相关信息，直接回答：不知道。不要猜。")


def fmt(m):
    return f"[{m.get('tm','')}] {'用户' if m['role']=='human' else '助手'}: {m['text']}"


def ctx_linear(msgs, q, budget):
    acc, tot = [], 0
    for m in reversed(msgs):
        s = fmt(m)
        if tot + len(s) > budget:
            break
        acc.append(s); tot += len(s)
    return "\n".join(reversed(acc))


def ctx_rag(msgs, q, budget, k=12):
    docs = [toks(m["text"]) for m in msgs]
    df = Counter()
    for d in docs:
        df.update(set(d))
    n = len(msgs); avgdl = sum(len(d) for d in docs) / max(1, n)
    idf = {w: math.log(1 + (n - df[w] + 0.5) / (df[w] + 0.5)) for w in df}
    qt = toks(q); scored = []
    for i, t in enumerate(docs):
        tf = Counter(t); s = 0
        for w in qt:
            if w in tf:
                s += idf.get(w, 0) * tf[w] * 2.2 / (tf[w] + 1.2 * (1 - 0.75 + 0.75 * len(t) / avgdl))
        scored.append((s, i))
    scored.sort(reverse=True)
    acc, tot = [], 0
    for s, i in scored[:k]:
        if s <= 0:
            break
        x = fmt(msgs[i])
        if tot + len(x) > budget:
            break
        acc.append(x); tot += len(x)
    return "\n".join(acc)


def chat(base, key, model, user, max_tokens=200):
    body = {"model": model, "temperature": 0, "max_tokens": max_tokens,
            "messages": [{"role": "system", "content": SYS}, {"role": "user", "content": user}]}
    req = urllib.request.Request(f"{base.rstrip('/')}/chat/completions", data=json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}"})
    for att in range(3):
        try:
            r = json.loads(urllib.request.urlopen(req, timeout=120).read())
            return (r["choices"][0]["message"]["content"] or "").strip(), r.get("usage", {}).get("prompt_tokens", 0)
        except Exception:
            if att == 2:
                raise
            time.sleep(2)


def norm(s):
    return re.sub(r"\s+", "", (s or "").lower()).replace("月", "-").replace("日", "")


def score(q, ans):
    a = norm(ans)
    if q.get("abstain"):
        return any(k in a for k in ABSTAIN)
    if q.get("any2"):
        return sum(1 for k in q["any2"] if k.lower() in a) >= 2
    return all(any(v.lower() in a for v in grp) for grp in (q.get("need") or []))


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--input", help="original transcript (same one used for build)")
    p.add_argument("--db", required=True)
    p.add_argument("--scope", required=True)
    p.add_argument("--questions", required=True)
    p.add_argument("--base-url", default="https://api.openai.com/v1")
    p.add_argument("--api-key", default="")
    p.add_argument("--model", default="gpt-4o-mini")
    p.add_argument("--budget", type=int, default=18000)
    p.add_argument("--out", default="benchmark-report.md")
    a = p.parse_args()

    msgs = load_input(a.input) if a.input else []
    Q = [json.loads(x) for x in Path(a.questions).read_text(encoding="utf-8").splitlines() if x.strip()]
    methods = {"A_linear": lambda q: ctx_linear(msgs, q, a.budget) if msgs else "",
               "B_rag": lambda q: ctx_rag(msgs, q, a.budget) if msgs else "",
               "C_net": lambda q: build_context(a.db, q, scope=a.scope)["context"]}
    res = []
    for name, fn in methods.items():
        for q in Q:
            ctx = fn(q["q"])
            ans, pt = chat(a.base_url, a.api_key, a.model, f"【上下文】\n{ctx}\n\n【问题】{q['q']}")
            res.append({"method": name, "id": q["id"], "type": q.get("type", "?"), "ok": score(q, ans), "pt": pt})
    types = sorted({r["type"] for r in res})
    L = ["# topic-threads benchmark", "", f"model={a.model} · n={len(Q)} · budget={a.budget} chars", "",
         "| method | accuracy | avg prompt tokens |", "|---|---|---|"]
    for name in methods:
        rr = [r for r in res if r["method"] == name]
        L.append(f"| {name} | {sum(r['ok'] for r in rr)}/{len(rr)} = {sum(r['ok'] for r in rr)/max(1,len(rr)):.1%} | {sum(r['pt'] for r in rr)/max(1,len(rr)):.0f} |")
    L += ["", "| type | " + " | ".join(methods) + " |", "|---|" + "---|" * len(methods)]
    for t in types:
        row = []
        for name in methods:
            rr = [r for r in res if r["method"] == name and r["type"] == t]
            row.append(f"{sum(r['ok'] for r in rr)}/{len(rr)}")
        L.append(f"| {t} | " + " | ".join(row) + " |")
    Path(a.out).write_text("\n".join(L), encoding="utf-8")
    print("\n".join(L))


if __name__ == "__main__":
    main()
