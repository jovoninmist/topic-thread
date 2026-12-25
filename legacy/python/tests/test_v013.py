"""Regression tests for v0.1.3 reliability fixes (third-party audit findings)."""
import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from topicthreads.extract import build_graph
from topicthreads.store import import_graph, load_graph


def _msgs(n=2):
    return [{"role": "human", "text": f"msg {i}", "ts": 0, "tm": "12-20 10:00"} for i in range(n)]


class V013(unittest.TestCase):
    def test_same_label_different_type_stay_separate(self):
        out = {"nodes": [
            {"type": "topic", "label": "支付", "summary": "支付话题", "time": "12-20"},
            {"type": "fact", "label": "支付", "summary": "支付是事实", "time": "12-20"},
        ], "edges": []}
        g = build_graph(_msgs(1), llm=lambda p: json.dumps(out, ensure_ascii=False), chunk_size=1)
        types = sorted(n["type"] for n in g["nodes"])
        self.assertEqual(types, ["fact", "topic"])

    def test_same_label_across_chunks_keeps_latest_and_history(self):
        outs = [
            {"nodes": [{"type": "decision", "label": "采用稳定币", "summary": "先支持 USDC 收款", "time": "12-10"}], "edges": []},
            {"nodes": [{"type": "decision", "label": "采用稳定币", "summary": "改为先支持法币收款", "time": "12-20"}], "edges": []},
        ]
        calls = {"i": 0}

        def llm(p):
            o = outs[min(calls["i"], 1)]
            calls["i"] += 1
            return json.dumps(o, ensure_ascii=False)

        g = build_graph(_msgs(2), llm=llm, chunk_size=1)
        self.assertEqual(len(g["nodes"]), 1)
        n = g["nodes"][0]
        self.assertEqual(n["summary"], "改为先支持法币收款")
        self.assertEqual(n["time"], "12-20")
        self.assertTrue(n["history"] and n["history"][0]["summary"] == "先支持 USDC 收款")

    def test_empty_graph_does_not_wipe_existing(self):
        f = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        f.close()
        self.addCleanup(os.unlink, f.name)
        old = {"nodes": [{"id": "T1", "type": "topic", "label": "旧话题", "summary": "old", "time": "12-01"}], "edges": []}
        import_graph(f.name, old, "s")
        with self.assertRaises(ValueError):
            import_graph(f.name, {"nodes": [], "edges": []}, "s")
        self.assertEqual(len(load_graph(f.name, "s")["nodes"]), 1)

    def test_scrub_all_fields(self):
        out = {"nodes": [{
            "type": "fact", "label": "账号信息",
            "summary": "token=abc123 是密钥",
            "detail": "password=p@ss 13812345678",
            "ev": "sk-abcdef1234567890",
            "time": "12-20",
        }], "edges": [{"from": "账号信息", "to": "账号信息", "rel": "相关", "ev": "Bearer xyz"}]}
        g = build_graph(_msgs(1), llm=lambda p: json.dumps(out, ensure_ascii=False), chunk_size=1)
        blob = json.dumps(g, ensure_ascii=False)
        for bad in ("abc123", "p@ss", "13812345678", "sk-abcdef1234567890", "Bearer xyz"):
            self.assertNotIn(bad, blob, bad)
        self.assertIn("[脱敏]", g["nodes"][0]["summary"])

    def test_transaction_rolls_back_on_failure(self):
        f = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        f.close()
        self.addCleanup(os.unlink, f.name)
        old = {"nodes": [{"id": "T1", "type": "topic", "label": "旧", "summary": "keep", "time": "12-01"}], "edges": []}
        import_graph(f.name, old, "s")
        bad = {"nodes": [{"id": "T2", "type": "topic", "label": "新", "summary": object(), "time": "12-20"}], "edges": []}
        with self.assertRaises(Exception):
            import_graph(f.name, bad, "s")
        g = load_graph(f.name, "s")
        self.assertEqual([n["id"] for n in g["nodes"]], ["T1"])


if __name__ == "__main__":
    unittest.main()
