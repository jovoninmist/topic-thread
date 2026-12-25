#!/usr/bin/env python3
"""DSH hook bridge for topic-threads autopilot.

Usage (from DSH hooks config):
  python3 dsh_hook.py prompt   # UserPromptSubmit  -> reads JSON on stdin, prints topic cards (stdout)
  python3 dsh_hook.py stop     # Stop              -> saves the turn: messages + judge + graph update
  python3 dsh_hook.py session_end

Env:
  TOPIC_THREADS_DB            default ~/.topic-threads/dsh.db
  OPENAI_BASE_URL / OPENAI_API_KEY / TOPIC_THREADS_JUDGE_MODEL   (used by `stop`; prompt is LLM-free)
"""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path


def _db() -> str:
    return os.environ.get("TOPIC_THREADS_DB") or str(Path.home() / ".topic-threads" / "dsh.db")


def _state_file() -> Path:
    p = Path(os.path.expanduser("~/.topic-threads"))
    p.mkdir(parents=True, exist_ok=True)
    return p / "dsh_last_prompt.json"


def _load_state() -> dict:
    try:
        return json.loads(_state_file().read_text(encoding="utf-8"))
    except Exception:
        return {}


def _save_state(d: dict) -> None:
    try:
        _state_file().write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")
    except Exception:
        pass


def main() -> None:
    mode = sys.argv[1] if len(sys.argv) > 1 else "prompt"
    raw = sys.stdin.read() if not sys.stdin.isatty() else ""
    try:
        payload = json.loads(raw) if raw.strip() else {}
    except Exception:
        payload = {}
    sid = str(payload.get("session_id") or payload.get("sessionId") or payload.get("thread_id") or "default")

    if mode == "prompt":
        prompt = str(payload.get("prompt") or payload.get("text") or "")
        st = _load_state()
        st[sid] = prompt
        _save_state(st)
        try:
            from topicthreads.autopilot import pre_turn

            ctx = pre_turn(_db(), sid, prompt, max_chars=2500)
        except Exception:
            ctx = ""
        if ctx:
            sys.stdout.write(ctx + "\n")
    elif mode == "stop":
        reply = str(payload.get("lastAssistantText") or payload.get("last_assistant_text") or "")
        prompt = _load_state().get(sid, "")
        if not prompt:
            return
        try:
            from topicthreads.autopilot import post_turn

            post_turn(_db(), sid, prompt, reply)  # env: OPENAI_BASE_URL/API_KEY/MODEL
        except Exception:
            pass
    # session_end: nothing to flush in v0.3.0


if __name__ == "__main__":
    main()
