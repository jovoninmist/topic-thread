"""Web panel: graph + timeline + routing (read-only HTTP server)."""
from __future__ import annotations

import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from .route import build_context
from .store import load_graph, search_nodes, stats

_TEMPLATE = Path(__file__).with_name("panel_template.html").read_text(encoding="utf-8")


def make_handler(db_path: str, default_scope: str | None = None, default_question: str = ""):
    class Handler(BaseHTTPRequestHandler):
        server_version = "topic-threads-panel/0.1"

        def log_message(self, fmt, *args):  # quieter logs
            print("[panel]", fmt % args, flush=True)

        def _send(self, code: int, body: bytes, ctype: str):
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)

        def _json(self, obj):
            self._send(200, json.dumps(obj, ensure_ascii=False).encode("utf-8"), "application/json; charset=utf-8")

        def do_GET(self):
            u = urlparse(self.path)
            qs = parse_qs(u.query)
            scope = (qs.get("scope", [default_scope])[0] or None)
            try:
                if u.path in ("/", "/index.html"):
                    g = load_graph(db_path, scope)
                    data = json.dumps(g, ensure_ascii=False).replace("</", "<\\/")
                    html = _TEMPLATE.replace("__DATA__", data)
                    self._send(200, html.encode("utf-8"), "text/html; charset=utf-8")
                elif u.path == "/api/graph":
                    self._json(load_graph(db_path, scope))
                elif u.path == "/api/stats":
                    self._json(stats(db_path, scope))
                elif u.path == "/api/scopes":
                    self._json(stats(db_path)["scopes"])
                elif u.path == "/api/search":
                    q = qs.get("q", [""])[0]
                    self._json(search_nodes(db_path, q, scope, limit=int(qs.get("limit", ["20"])[0])))
                elif u.path == "/api/route":
                    q = qs.get("q", [default_question])[0]
                    self._json(build_context(db_path, q, scope=scope, k=int(qs.get("k", ["2"])[0])))
                else:
                    self._send(404, b"not found", "text/plain; charset=utf-8")
            except Exception as e:  # noqa: BLE001
                if u.path in ("/", "/index.html"):
                    self._send(400, f"<pre>error: {e}</pre>".encode("utf-8"), "text/html; charset=utf-8")
                else:
                    self._json({"error": str(e)})

    return Handler


def serve(db_path: str, scope: str | None = None, host: str = "127.0.0.1", port: int = 8811):
    httpd = ThreadingHTTPServer((host, port), make_handler(db_path, scope))
    print(f"[panel] http://{host}:{port}  db={db_path}  scope={scope}", flush=True)
    httpd.serve_forever()
