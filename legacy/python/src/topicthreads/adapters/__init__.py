"""Conversation input loaders (agent-agnostic, no external service).

Supported:
- generic JSONL: {"role": "user|assistant", "content": "...", "ts": 1}
- Claude Code sessions: ~/.claude/projects/**/*.jsonl
- Codex CLI sessions:   ~/.codex/sessions/**/*.jsonl  (response_item / message)
- plain markdown/text transcripts: lines starting with "User:" / "Assistant:" etc.
- a directory: picks the newest *.jsonl under it.

Everything is pure stdlib; returns a list of {role, text, ts, tm}.
"""
from __future__ import annotations

import json
import re
from datetime import datetime
from pathlib import Path
from typing import Any

_PREFIX = re.compile(
    r"^\s*(?:###\s*)?(user|human|me|用户|assistant|ai|bot|助手|gpt|claude|codex)\s*[:：]\s*(.*)$",
    re.I,
)
_ROLE_MAP = {
    "user": "human", "human": "human", "me": "human", "用户": "human",
    "assistant": "ai", "ai": "ai", "bot": "ai", "助手": "ai", "gpt": "ai", "claude": "ai", "codex": "ai",
}


def _text_of(content: Any) -> str:
    """Extract plain text from str or list-of-parts (OpenAI/Anthropic shapes)."""
    if content is None:
        return ""
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        out = []
        for x in content:
            if isinstance(x, str):
                out.append(x)
            elif isinstance(x, dict):
                # ignore thinking / tool_use / tool_result
                if x.get("type") in ("thinking", "tool_use", "tool_result", "image"):
                    continue
                t = x.get("text") or x.get("content") or ""
                if isinstance(t, str) and t:
                    out.append(t)
        return "\n".join(out)
    if isinstance(content, dict):
        return str(content.get("text") or "")
    return str(content)


def _ts_to_tm(v: Any) -> tuple[int, str]:
    if v is None or v == "":
        return 0, ""
    try:
        if isinstance(v, (int, float)) or (isinstance(v, str) and v.isdigit()):
            n = int(float(v))
            if n > 10_000_000_000:  # ms
                n //= 1000
            return n, datetime.fromtimestamp(n).strftime("%m-%d %H:%M")
        s = str(v).replace("Z", "+00:00")
        d = datetime.fromisoformat(s)
        return int(d.timestamp()), d.strftime("%m-%d %H:%M")
    except Exception:  # noqa: BLE001
        return 0, str(v)[:16]


def _norm(role: Any, content: Any, ts: Any, max_chars: int) -> dict[str, Any] | None:
    r = _ROLE_MAP.get(str(role or "").strip().lower())
    if not r:
        return None
    text = " ".join(_text_of(content).split())
    if not text:
        return None
    t, tm = _ts_to_tm(ts)
    return {"role": r, "text": text[:max_chars], "ts": t, "tm": tm}


def load_jsonl(path: str | Path, max_chars: int = 1400) -> list[dict[str, Any]]:
    """Generic + Claude Code + Codex CLI JSONL (auto per line)."""
    out: list[dict[str, Any]] = []
    for line in Path(path).read_text(encoding="utf-8", errors="ignore").splitlines():
        line = line.strip()
        if not line.startswith("{"):
            continue
        try:
            d = json.loads(line)
        except Exception:  # noqa: BLE001
            continue

        # Codex CLI: {"type":"response_item","payload":{"type":"message","role":..,"content":[..]}}
        if d.get("type") == "response_item":
            p = d.get("payload") or {}
            if p.get("type") == "message":
                m = _norm(p.get("role"), p.get("content"), d.get("timestamp"), max_chars)
                if m:
                    out.append(m)
            continue

        # Claude Code: {"type":"user|assistant","message":{"role":..,"content":..},"timestamp":..}
        msg = d.get("message")
        if isinstance(msg, dict) and msg.get("role"):
            m = _norm(msg.get("role"), msg.get("content"), d.get("timestamp"), max_chars)
            if m:
                out.append(m)
            continue

        # generic: {"role":..,"content":..} or {"role":..,"text":..}
        if d.get("role"):
            m = _norm(d.get("role"), d.get("content", d.get("text")), d.get("ts", d.get("timestamp")), max_chars)
            if m:
                out.append(m)
            continue

        # {"type":"user|assistant","content":..}
        if d.get("type") in ("user", "assistant", "ai", "human"):
            m = _norm(d.get("type"), d.get("content", d.get("text")), d.get("ts", d.get("timestamp")), max_chars)
            if m:
                out.append(m)
    return out


def load_markdown(path: str | Path, max_chars: int = 1400) -> list[dict[str, Any]]:
    """Plain text/markdown transcript: lines starting with User:/Assistant:/用户:/助手:."""
    out: list[dict[str, Any]] = []
    cur_role: str | None = None
    buf: list[str] = []

    def flush():
        nonlocal cur_role, buf
        if cur_role and buf:
            text = " ".join(" ".join(buf).split())
            if text:
                out.append({"role": cur_role, "text": text[:max_chars], "ts": 0, "tm": ""})
        cur_role, buf = None, []

    for line in Path(path).read_text(encoding="utf-8", errors="ignore").splitlines():
        m = _PREFIX.match(line)
        if m:
            flush()
            cur_role = _ROLE_MAP[m.group(1).lower()]
            buf = [m.group(2)]
        elif cur_role is not None:
            buf.append(line)
    flush()
    return out


def resolve_inputs(path: str | Path) -> list[Path]:
    """A file -> [file]; a directory -> all *.jsonl under it (oldest→newest)."""
    p = Path(path).expanduser()
    if p.is_dir():
        cands = sorted(p.rglob("*.jsonl"), key=lambda x: x.stat().st_mtime)
        if not cands:
            cands = sorted([x for x in p.rglob("*") if x.is_file()], key=lambda x: x.stat().st_mtime)
        if not cands:
            raise FileNotFoundError(f"no transcript files under {p}")
        return cands
    return [p]


def resolve_input(path: str | Path) -> Path:
    """Backward-compatible: first file of resolve_inputs."""
    return resolve_inputs(path)[0]


def load_input(path: str | Path, fmt: str = "auto", max_chars: int = 1400) -> list[dict[str, Any]]:
    """Load conversation transcript(s); a directory loads ALL *.jsonl (mtime order)."""
    files = resolve_inputs(path)
    out: list[dict[str, Any]] = []
    for p in files:
        f = (fmt or "auto").lower()
        if f == "auto":
            f = "markdown" if p.suffix.lower() in (".md", ".markdown", ".txt") else "jsonl"
        if f in ("jsonl", "codex", "claude", "claude-code"):
            out.extend(load_jsonl(p, max_chars))
        elif f in ("md", "markdown", "txt"):
            out.extend(load_markdown(p, max_chars))
        else:
            raise ValueError(f"unknown format: {fmt} (use auto|jsonl|markdown)")
    if out and all(m.get("ts") for m in out):  # only sort when every msg has a ts
        out.sort(key=lambda m: m.get("ts") or 0)
    return out
