import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from topicthreads.route import build_context, detect_date
from topicthreads.store import (
    import_graph, load_graph, neighbors, search_nodes, stats, timeline,
)

DEMO = {
    "nodes": [
        {"id": "T1", "type": "topic", "label": "外网接入", "summary": "端口映射与 DDNS", "time": "12-23",
         "detail": ""},
        {"id": "E1", "type": "event", "label": "映射生效", "summary": "外网 18080 到 8080 打通", "time": "12-23",
         "detail": "12-23 14:05 网络通了"},
        {"id": "F1", "type": "fact", "label": "公网 IP", "summary": "203.0.113.7", "time": "12-23",
         "detail": "203.0.113.7"},
        {"id": "T2", "type": "topic", "label": "素材库", "summary": "微盘素材库与索引", "time": "12-21",
         "detail": ""},
        {"id": "F2", "type": "fact", "label": "素材库目录", "summary": "素材库/产品素材库", "time": "12-21",
         "detail": "产品素材库"},
    ],
    "edges": [
        {"s": "E1", "t": "T1", "rel": "属于"},
        {"s": "F1", "t": "T1", "rel": "属于"},
        {"s": "F2", "t": "T2", "rel": "属于"},
        {"s": "T1", "t": "T2", "rel": "支撑"},
    ],
}


class Smoke(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        self.tmp.close()
        self.db = self.tmp.name
        import_graph(self.db, DEMO, "scope:a")

    def tearDown(self):
        os.unlink(self.db)

    def test_stats_and_load(self):
        s = stats(self.db, "scope:a")
        self.assertEqual(s["nodes"], 5)
        self.assertEqual(s["edges"], 4)
        g = load_graph(self.db)
        self.assertEqual(len(g["nodes"]), 5)

    def test_route(self):
        r = build_context(self.db, "外网接入后来怎么打通了？")
        self.assertIn("外网接入", r["context"])
        self.assertTrue(r["topics"])
        self.assertIn("18080", r["context"])

    def test_date_route(self):
        self.assertEqual(detect_date("12-23 发生了什么？"), "12-23")
        self.assertEqual(detect_date("2026-12-16 发生了什么？"), "12-16")
        self.assertEqual(detect_date("2026年12月16日"), "12-16")
        self.assertEqual(detect_date("12月16日"), "12-16")
        r = build_context(self.db, "12-23 当天发生了什么？")
        self.assertIn("映射生效", r["context"])

    def test_neighbors(self):
        n = neighbors(self.db, "T1", "scope:a")
        ids = {x["id"] for x in n["neighbors"]}
        self.assertEqual(ids, {"E1", "F1", "T2"})

    def test_search_and_timeline(self):
        self.assertEqual(search_nodes(self.db, "公网 IP")[0]["id"], "F1")
        self.assertEqual([n["id"] for n in timeline(self.db, date="12-21")], ["F2"])


if __name__ == "__main__":
    unittest.main()
