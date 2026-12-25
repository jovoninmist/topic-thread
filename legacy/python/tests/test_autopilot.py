"""Autopilot (pre/post turn) tests — mock judge, no network."""
import os
import sys
import tempfile
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

import topicthreads.autopilot as ap
from topicthreads.store import import_graph, load_graph, load_messages

G = {
    "nodes": [
        {"id": "T1", "type": "topic", "label": "外网接入", "summary": "端口映射与 DDNS", "time": "12-01"},
        {"id": "D1", "type": "decision", "label": "先做端口映射", "summary": "s", "time": "12-01"},
    ],
    "edges": [{"s": "D1", "t": "T1", "rel": "属于"}],
}


class Autopilot(unittest.TestCase):
    def setUp(self):
        f = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        f.close()
        self.db = f.name
        self.addCleanup(os.unlink, f.name)
        import_graph(self.db, G, "thread:t1")

    def test_pre_returns_context(self):
        out = ap.pre_turn(self.db, "t1", "外网接入是怎么做的？")
        self.assertIn("外网接入", out)
        self.assertIn(ap.PRE_HEADER, out)

    def test_pre_empty_for_slash(self):
        self.assertEqual(ap.pre_turn(self.db, "t1", "/clear"), "")

    def test_post_new_topic_and_messages(self):
        j = {"topic_id": "__new__", "new_label": "发布计划", "new_summary": "下周三发布",
             "intent": "decision", "has_decision": True, "decision_label": "推迟发布",
             "has_fact": False, "fact_label": "", "confidence": 0.9}
        with mock.patch.object(ap, "_judge", return_value=j):
            r = ap.post_turn(self.db, "t1", "我们决定把发布推迟到周五", "好的")
        self.assertTrue(r["ok"])
        g = load_graph(self.db, "thread:t1")
        topics = [n for n in g["nodes"] if n["type"] == "topic"]
        self.assertTrue(any(t["label"] == "发布计划" for t in topics))
        self.assertTrue(any(n["type"] == "decision" and n["label"] == "推迟发布" for n in g["nodes"]))
        self.assertEqual(len(load_messages(self.db, "thread:t1")), 2)

    def test_post_existing_topic(self):
        j = {"topic_id": "T1", "intent": "fact", "has_decision": False, "has_fact": True,
             "fact_label": "端口映射 18801", "confidence": 0.8}
        with mock.patch.object(ap, "_judge", return_value=j):
            r = ap.post_turn(self.db, "t1", "映射的外网端口是 18801", "记下了")
        self.assertTrue(r["ok"])
        self.assertEqual(r["topic_id"], "T1")
        g = load_graph(self.db, "thread:t1")
        self.assertTrue(any(n["type"] == "fact" and n["label"] == "端口映射 18801" for n in g["nodes"]))


if __name__ == "__main__":
    unittest.main()
