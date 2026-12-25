import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from topicthreads.adapters import load_input, load_markdown


class Adapters(unittest.TestCase):
    def _tmp(self, text, suffix=".jsonl"):
        f = tempfile.NamedTemporaryFile("w", suffix=suffix, delete=False, encoding="utf-8")
        f.write(text)
        f.close()
        self.addCleanup(os.unlink, f.name)
        return f.name

    def test_generic_jsonl(self):
        p = self._tmp(
            '{"role":"user","content":"你好","ts":1}\n'
            '{"role":"assistant","content":"你好！","ts":2}\n'
        )
        m = load_input(p)
        self.assertEqual([x["role"] for x in m], ["human", "ai"])
        self.assertEqual(m[0]["text"], "你好")

    def test_claude_code(self):
        p = self._tmp(
            '{"type":"user","message":{"role":"user","content":"hi"},"timestamp":"2026-12-23T10:00:00Z"}\n'
            '{"type":"assistant","message":{"role":"assistant","content":[{"type":"text","text":"hello"}]},"timestamp":"2026-12-23T10:00:05Z"}\n'
            '{"type":"assistant","message":{"role":"assistant","content":[{"type":"thinking","thinking":"x"}]}}\n'
        )
        m = load_input(p)
        self.assertEqual([x["text"] for x in m], ["hi", "hello"])

    def test_codex_cli(self):
        p = self._tmp(
            '{"timestamp":"2026-12-23T10:00:00Z","type":"response_item","payload":{"type":"message","role":"user","content":[{"type":"input_text","text":"q"}]}}\n'
            '{"type":"response_item","payload":{"type":"message","role":"assistant","content":[{"type":"output_text","text":"a"}]}}\n'
            '{"type":"response_item","payload":{"type":"function_call","name":"x"}}\n'
        )
        m = load_input(p)
        self.assertEqual([x["text"] for x in m], ["q", "a"])

    def test_markdown(self):
        p = self._tmp("User: hi\nAssistant: hello\nworld\n用户：谢谢\n", suffix=".md")
        m = load_markdown(p)
        self.assertEqual([x["role"] for x in m], ["human", "ai", "human"])
        self.assertEqual(m[1]["text"], "hello world")

    def test_dir_loads_all_jsonl(self):
        import time

        d = tempfile.mkdtemp()
        a = os.path.join(d, "a.jsonl")
        b = os.path.join(d, "b.jsonl")
        with open(a, "w") as f:
            f.write('{"role":"user","content":"old"}\n')
        time.sleep(0.02)
        with open(b, "w") as f:
            f.write('{"role":"user","content":"new"}\n')
        self.addCleanup(os.rmdir, d)
        self.addCleanup(os.unlink, b)
        self.addCleanup(os.unlink, a)
        self.assertEqual([m["text"] for m in load_input(d)], ["old", "new"])


if __name__ == "__main__":
    unittest.main()
