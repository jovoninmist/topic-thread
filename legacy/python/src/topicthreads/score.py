"""Tokenisation + TF-IDF scoring (no external deps, no embedding calls)."""
from __future__ import annotations

import math
import re
from collections import Counter

_ASCII = re.compile(r"[a-z0-9_\.\-]+")
_CJK = re.compile(r"[\u4e00-\u9fff]+")


def toks(s: str) -> list[str]:
    """Lowercase; CJK bigrams + ascii words."""
    s = (s or "").lower()
    out = _ASCII.findall(s)
    for w in _CJK.findall(s):
        if len(w) == 1:
            out.append(w)
        else:
            out.extend(w[i : i + 2] for i in range(len(w) - 1))
    return out


def idf_table(docs: list[set[str]]) -> dict[str, float]:
    n = len(docs)
    df: Counter[str] = Counter()
    for d in docs:
        df.update(d)
    return {w: math.log(1 + n / (1 + c)) for w, c in df.items()}


def overlap_score(query_tokens: set[str], doc_tokens: set[str], idf: dict[str, float]) -> float:
    return sum(idf.get(w, 0.0) for w in query_tokens & doc_tokens)
