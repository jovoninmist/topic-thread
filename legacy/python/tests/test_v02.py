"""v0.2.1: strict scopes, raw-message evidence, route fallback, panel defaults."""
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from topicthreads.route import build_context
from topicthreads.store import (
    evidence_for_node, import_graph, load_graph, load_messages, save_messages, stats,
)


class V02(unittest.TestCase):
    def setUp(self):
        f = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        f.close()
        self.db = f.name
        self.addCleanup(os.unlink, f.name)

    def test_multi_scope_requires_explicit_scope(self):
        g = {"nodes": [{"id": "T1", "type": "topic", "label": "话题", "summary": "s", "time": "12-01"}], "edges": []}
        import_graph(self.db, g, "a")
        import_graph(self.db, g, "b")
        with self.assertRaises(ValueError):
            load_graph(self.db)
        self.assertEqual(load_graph(self.db, "a")["scope"], "a")
        st = stats(self.db)
        self.assertIn("hint", st)
        self.assertEqual(len(st["scopes"]), 2)

    def test_single_scope_auto_ok(self):
        g = {"nodes": [{"id": "T1", "type": "topic", "label": "话题", "summary": "s", "time": "12-01"}], "edges": []}
        import_graph(self.db, g, "only")
        self.assertEqual(load_graph(self.db)["scope"], "only")

    def test_messages_evidence(self):
        msgs = [
            {"role": "human", "text": "我们决定周五发布", "tm": "12-01 10:00", "ts": 0},
            {"role": "ai", "text": "好的", "tm": "12-01 10:01", "ts": 0},
            {"role": "human", "text": "改到下周二", "tm": "12-02 09:00", "ts": 0},
        ]
        g = {"nodes": [{"id": "D1", "type": "decision", "label": "发布时间", "summary": "周五发布",
                        "time": "12-01", "ev": "#1"}], "edges": []}
        import_graph(self.db, g, "s")
        self.assertEqual(save_messages(self.db, "s", msgs), 3)
        self.assertEqual(len(load_messages(self.db, "s")), 3)
        ev = evidence_for_node(self.db, "D1", "s")
        self.assertEqual(ev["found"], 1)
        self.assertEqual(ev["messages"][0]["text"], "我们决定周五发布")

    def test_route_fallback_to_messages(self):
        g = {"nodes": [{"id": "F1", "type": "fact", "label": "无关事实", "summary": "x", "time": "12-01"}], "edges": []}
        import_graph(self.db, g, "s")
        save_messages(self.db, "s", [{"role": "human", "text": "部署窗口定在周五凌晨", "tm": "12-01", "ts": 0}])
        r = build_context(self.db, "部署窗口是哪天", scope="s")
        self.assertEqual(r["fallback"], "messages")
        self.assertIn("部署窗口", r["context"])
        self.assertEqual(r["topics"], [])

    def test_panel_default_host_local(self):
        import inspect

        from topicthreads.panel import serve
        sig = inspect.signature(serve)
        self.assertEqual(sig.parameters["host"].default, "127.0.0.1")


if __name__ == "__main__":
    unittest.main()
