/**
 * SQLite storage for per-conversation topic graphs.
 *
 * The schema stays compatible with topic-threads v0.3.0 (nodes/edges/messages/
 * meta) and migrates old databases in place by adding the columns the native
 * plugin needs. node:sqlite keeps the plugin dependency-free.
 */
import { DatabaseSync } from 'node:sqlite';
import { chmodSync, existsSync, mkdirSync, realpathSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { clip, isGenericLabelText, normLabel } from './util.js';
import { rankByQuery } from './score.js';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS nodes (
  scope   TEXT NOT NULL,
  id      TEXT NOT NULL,
  type    TEXT NOT NULL,
  label   TEXT NOT NULL,
  summary TEXT DEFAULT '',
  detail  TEXT DEFAULT '',
  time    TEXT DEFAULT '',
  ev      TEXT DEFAULT '',
  history TEXT DEFAULT '',
  PRIMARY KEY (scope, id)
);
CREATE TABLE IF NOT EXISTS edges (
  scope TEXT NOT NULL,
  src   TEXT NOT NULL,
  dst   TEXT NOT NULL,
  rel   TEXT NOT NULL,
  ev    TEXT DEFAULT '',
  PRIMARY KEY (scope, src, dst, rel)
);
CREATE TABLE IF NOT EXISTS meta (
  k TEXT PRIMARY KEY,
  v TEXT
);
CREATE TABLE IF NOT EXISTS messages (
  scope      TEXT NOT NULL,
  idx        INTEGER NOT NULL,
  role       TEXT DEFAULT '',
  tm         TEXT DEFAULT '',
  text       TEXT DEFAULT '',
  src_id     TEXT,
  turn       INTEGER,
  created_at INTEGER,
  PRIMARY KEY (scope, idx)
);
CREATE TABLE IF NOT EXISTS settings (
  k TEXT PRIMARY KEY,
  v TEXT
);
CREATE TABLE IF NOT EXISTS judged_turns (
  session_id  TEXT NOT NULL,
  turn        INTEGER NOT NULL,
  status      TEXT NOT NULL,
  started_at  INTEGER,
  finished_at INTEGER,
  error       TEXT,
  model       TEXT,
  PRIMARY KEY (session_id, turn)
);
`;

function parseHistory(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string' || value.trim() === '') return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function historyJson(value) {
  if (Array.isArray(value)) return JSON.stringify(value);
  if (typeof value === 'string' && value.trim() !== '') {
    try { return JSON.stringify(JSON.parse(value)); } catch { return '[]'; }
  }
  return '[]';
}

function formatLocal(ms) {
  const d = new Date(ms);
  return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function nullIfEmpty(value) {
  const s = value === undefined || value === null ? '' : String(value);
  return s === '' ? null : s;
}

export class Store {
  constructor(file) {
    this.file = file;
    this.db = null;
    this.closed = false;
    if (file !== ':memory:') {
      const dir = dirname(resolve(file));
      mkdirSync(dir, { recursive: true, mode: 0o700 });
    }
    this.db = new DatabaseSync(file);
    try {
      this.db.exec('PRAGMA journal_mode = WAL');
      this.db.exec('PRAGMA busy_timeout = 5000');
      this.db.exec('PRAGMA synchronous = NORMAL');
      this.db.exec(SCHEMA);
      this.migrate();
      if (file !== ':memory:') {
        try { chmodSync(file, 0o600); } catch { /* best effort */ }
      }
    } catch (error) {
      try { this.db.close(); } catch { /* ignore */ }
      this.closed = true;
      throw error;
    }
  }

  migrate() {
    const nodeCols = new Set(this.db.prepare('PRAGMA table_info(nodes)').all().map(r => r.name));
    if (!nodeCols.has('history')) this.db.exec("ALTER TABLE nodes ADD COLUMN history TEXT DEFAULT ''");
    const msgCols = new Set(this.db.prepare('PRAGMA table_info(messages)').all().map(r => r.name));
    if (!msgCols.has('src_id')) this.db.exec('ALTER TABLE messages ADD COLUMN src_id TEXT');
    if (!msgCols.has('turn')) this.db.exec('ALTER TABLE messages ADD COLUMN turn INTEGER');
    if (!msgCols.has('created_at')) this.db.exec('ALTER TABLE messages ADD COLUMN created_at INTEGER');
    this.db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_messages_src ON messages(scope, src_id) WHERE src_id IS NOT NULL AND src_id <> \'\'');
    this.db.exec('CREATE INDEX IF NOT EXISTS idx_nodes_scope_type ON nodes(scope, type)');
    this.db.exec('CREATE INDEX IF NOT EXISTS idx_edges_scope ON edges(scope)');
    // v0.1.0 fallback path formatted a missing timestamp as epoch 0 (e.g. 01-01 08:00
    // in Asia/Shanghai). Recover those rows from created_at when it is available.
    const epochTm = formatLocal(0);
    const badTimes = this.db.prepare('SELECT scope, idx, created_at FROM messages WHERE tm = ? AND created_at IS NOT NULL').all(epochTm);
    for (const row of badTimes) {
      this.db.prepare('UPDATE messages SET tm = ? WHERE scope = ? AND idx = ?').run(formatLocal(Number(row.created_at)), row.scope, row.idx);
    }
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    try { this.db.close(); } catch { /* ignore */ }
  }

  transaction(fn) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const out = fn();
      this.db.exec('COMMIT');
      return out;
    } catch (error) {
      try { this.db.exec('ROLLBACK'); } catch { /* ignore */ }
      throw error;
    }
  }

  // ---- meta / settings -------------------------------------------------

  getMeta(key) {
    const row = this.db.prepare('SELECT v FROM meta WHERE k = ?').get(key);
    return row ? row.v : null;
  }

  setMeta(key, value) {
    this.db.prepare('INSERT OR REPLACE INTO meta(k, v) VALUES (?, ?)').run(key, value === null || value === undefined ? '' : String(value));
  }

  getSetting(key = 'plugin') {
    const row = this.db.prepare('SELECT v FROM settings WHERE k = ?').get(key);
    if (!row || !row.v) return null;
    try { return JSON.parse(row.v); } catch { return null; }
  }

  setSetting(key, value) {
    this.db.prepare('INSERT OR REPLACE INTO settings(k, v) VALUES (?, ?)').run(key, JSON.stringify(value));
  }

  // ---- scopes / graph --------------------------------------------------

  scopeNames() {
    const names = new Set();
    for (const table of ['nodes', 'edges', 'messages']) {
      for (const row of this.db.prepare(`SELECT DISTINCT scope FROM ${table}`).all()) names.add(row.scope);
    }
    return [...names];
  }

  getScopes() {
    const labels = new Map();
    for (const row of this.db.prepare("SELECT k, v FROM meta WHERE k LIKE 'label:%'").all()) {
      labels.set(row.k.slice('label:'.length), row.v);
    }
    const updatedMeta = new Map();
    for (const row of this.db.prepare("SELECT k, v FROM meta WHERE k LIKE 'updated:%'").all()) {
      updatedMeta.set(row.k.slice('updated:'.length), Number(row.v) || 0);
    }
    const nodes = new Map();
    for (const row of this.db.prepare('SELECT scope, COUNT(*) AS n FROM nodes GROUP BY scope').all()) nodes.set(row.scope, row.n);
    const edges = new Map();
    for (const row of this.db.prepare('SELECT scope, COUNT(*) AS n FROM edges GROUP BY scope').all()) edges.set(row.scope, row.n);
    const messages = new Map();
    const msgTimes = new Map();
    for (const row of this.db.prepare('SELECT scope, COUNT(*) AS n, MAX(created_at) AS m FROM messages GROUP BY scope').all()) {
      messages.set(row.scope, row.n);
      msgTimes.set(row.scope, row.m ?? 0);
    }
    const scopes = [...new Set([...nodes.keys(), ...edges.keys(), ...messages.keys(), ...labels.keys(), ...updatedMeta.keys()])];
    const out = [];
    for (const scope of scopes) {
      let label = labels.get(scope) ?? '';
      if (!label) {
        const first = this.db.prepare("SELECT text FROM messages WHERE scope = ? AND role IN ('human','user') ORDER BY idx LIMIT 1").get(scope);
        if (first?.text) label = clip(first.text.replace(/\s+/g, ' '), 80);
      }
      if (isGenericLabelText(label)) {
        const topic = this.db.prepare("SELECT label FROM nodes WHERE scope = ? AND type = 'topic' ORDER BY id LIMIT 1").get(scope);
        if (topic?.label) label = topic.label;
      }
      const nodeCount = nodes.get(scope) ?? 0;
      const msgCount = messages.get(scope) ?? 0;
      if (nodeCount === 0 && msgCount === 0) continue;
      let updated = updatedMeta.get(scope) ?? 0;
      if (updated > 0 && updated < 1e12) updated *= 1000;
      updated = Math.max(updated, Number(msgTimes.get(scope) ?? 0));
      out.push({
        scope,
        label: label || scope,
        nodes: nodeCount,
        edges: edges.get(scope) ?? 0,
        messages: msgCount,
        updated,
      });
    }
    out.sort((a, b) => b.updated - a.updated || b.nodes - a.nodes);
    return out;
  }

  scopeForSession(sessionId) {
    return `dsh:${sessionId}`;
  }

  resolveScope(scope) {
    if (scope !== undefined && scope !== null && String(scope).trim() !== '') return String(scope).trim();
    const names = this.scopeNames().filter(s => {
      const row = this.db.prepare('SELECT 1 AS x FROM nodes WHERE scope = ? LIMIT 1').get(s) ?? this.db.prepare('SELECT 1 AS x FROM messages WHERE scope = ? LIMIT 1').get(s);
      return Boolean(row);
    });
    if (names.length === 0) return null;
    if (names.length > 1) throw new Error(`multiple scopes in this db (${names.slice(0, 8).join(', ')}${names.length > 8 ? ' ...' : ''}); pass scope explicitly`);
    return names[0];
  }

  loadGraph(scope = null) {
    let sc = scope;
    if (sc === null || sc === undefined || sc === '') {
      const names = this.scopeNames();
      if (names.length === 0) return { scope: null, nodes: [], edges: [] };
      if (names.length > 1) throw new Error(`multiple scopes in this db (${names.slice(0, 8).join(', ')}${names.length > 8 ? ' ...' : ''}); pass scope explicitly`);
      sc = names[0];
    }
    const nodes = this.db.prepare('SELECT * FROM nodes WHERE scope = ?').all(sc).map(row => ({
      scope: row.scope,
      id: row.id,
      type: row.type,
      label: row.label ?? '',
      summary: row.summary ?? '',
      detail: row.detail ?? '',
      time: row.time ?? '',
      ev: row.ev ?? '',
      history: parseHistory(row.history),
    }));
    const edges = this.db.prepare('SELECT * FROM edges WHERE scope = ?').all(sc).map(row => ({
      scope: row.scope,
      s: row.src,
      t: row.dst,
      rel: row.rel,
      ev: row.ev ?? '',
    }));
    return { scope: sc, nodes, edges };
  }

  getNode(scope, id) {
    const graph = this.loadGraph(scope);
    return graph.nodes.find(n => n.id === id) ?? null;
  }

  neighbors(scope, id, depth = 1) {
    const graph = this.loadGraph(scope);
    const nmap = new Map(graph.nodes.map(n => [n.id, n]));
    const adj = new Map();
    for (const e of graph.edges) {
      if (!adj.has(e.s)) adj.set(e.s, []);
      adj.get(e.s).push({ to: e.t, rel: e.rel, dir: 'out' });
      if (!adj.has(e.t)) adj.set(e.t, []);
      adj.get(e.t).push({ to: e.s, rel: e.rel, dir: 'in' });
    }
    const seen = new Set([id]);
    let frontier = [id];
    const outEdges = [];
    for (let i = 0; i < Math.max(1, Number(depth) || 1); i++) {
      const next = [];
      for (const u of frontier) {
        for (const a of adj.get(u) ?? []) {
          outEdges.push({ src: u, dst: a.to, rel: a.rel });
          if (!seen.has(a.to) && nmap.has(a.to)) {
            seen.add(a.to);
            next.push(a.to);
          }
        }
      }
      frontier = next;
    }
    return {
      node: nmap.get(id) ?? null,
      neighbors: [...seen].filter(x => x !== id && nmap.has(x)).map(x => nmap.get(x)),
      edges: outEdges,
    };
  }

  search(scope, query, limit = 10) {
    const graph = this.loadGraph(scope);
    const ranked = rankByQuery(query, graph.nodes.map(n => ({ label: n.label, summary: n.summary, detail: n.detail, node: n })));
    return ranked.slice(0, Math.max(1, Number(limit) || 10)).map(x => x.doc.node);
  }

  timeline(scope, { date = '', start = '', end = '' } = {}) {
    const graph = this.loadGraph(scope);
    const out = graph.nodes.filter(n => {
      if (n.type === 'topic') return false;
      const t = n.time || '';
      if (date && !t.startsWith(date)) return false;
      if (start && t && t < start) return false;
      if (end && t && t > end) return false;
      return true;
    });
    out.sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
    return out;
  }

  loadMessages(scope) {
    return this.db.prepare('SELECT idx, role, tm, text FROM messages WHERE scope = ? ORDER BY idx').all(scope).map(row => ({
      idx: row.idx,
      role: row.role ?? '',
      tm: row.tm ?? '',
      text: row.text ?? '',
    }));
  }

  evidence(scope, nodeId) {
    const node = this.getNode(scope, nodeId);
    if (!node) return { error: 'not found', id: nodeId, scope };
    const ids = [...new Set([...String(node.ev ?? '').matchAll(/#(\d+)/g)].map(m => Number(m[1])))].sort((a, b) => a - b);
    const messages = [];
    if (ids.length > 0) {
      const placeholders = ids.map(() => '?').join(',');
      for (const row of this.db.prepare(`SELECT idx, role, tm, text FROM messages WHERE scope = ? AND idx IN (${placeholders}) ORDER BY idx`).all(scope, ...ids)) {
        messages.push({ idx: row.idx, role: row.role ?? '', tm: row.tm ?? '', text: row.text ?? '' });
      }
    }
    return {
      node_id: nodeId,
      scope,
      ev: node.ev ?? '',
      messages,
      found: messages.length,
      hint: messages.length > 0 ? '' : 'no raw messages stored for this scope / no #idx in ev',
    };
  }

  stats(scope = null) {
    const names = this.scopeNames();
    if (scope === null || scope === undefined || scope === '') {
      if (names.length > 1) return { scope: null, scopes: this.getScopes(), hint: 'multiple scopes: pass scope explicitly' };
    }
    const sc = scope || (names.length === 1 ? names[0] : null);
    if (!sc) return { scope: null, nodes: 0, edges: 0, by_type: {}, scopes: this.getScopes() };
    const graph = this.loadGraph(sc);
    const by = {};
    for (const n of graph.nodes) by[n.type] = (by[n.type] ?? 0) + 1;
    const msgCount = this.db.prepare('SELECT COUNT(*) AS n FROM messages WHERE scope = ?').get(sc).n;
    return { scope: sc, nodes: graph.nodes.length, edges: graph.edges.length, messages: msgCount, by_type: by, scopes: this.getScopes() };
  }

  // ---- writes ----------------------------------------------------------

  _nodeValues(n) {
    return [
      n.type ?? 'topic',
      n.label ?? n.id ?? '',
      n.summary ?? '',
      n.detail ?? '',
      n.time ?? '',
      n.ev ?? '',
      historyJson(n.history),
    ];
  }

  _insertNode(scope, n) {
    this.db.prepare(
      'INSERT OR REPLACE INTO nodes(scope,id,type,label,summary,detail,time,ev,history) VALUES (?,?,?,?,?,?,?,?,?)',
    ).run(scope, String(n.id), ...this._nodeValues(n));
  }

  _insertEdge(scope, e) {
    const s = e.s ?? e.src;
    const t = e.t ?? e.dst;
    if (!s || !t) return false;
    this.db.prepare('INSERT OR REPLACE INTO edges(scope,src,dst,rel,ev) VALUES (?,?,?,?,?)').run(scope, String(s), String(t), String(e.rel ?? '属于'), String(e.ev ?? ''));
    return true;
  }

  _touch(scope) {
    this.setMeta(`updated:${scope}`, Math.floor(Date.now() / 1000));
  }

  importGraph(scope, graph, { replace = true } = {}) {
    const nodes = (graph.nodes ?? []).filter(n => n && n.id);
    if (replace && nodes.length === 0) throw new Error('refusing to replace scope with an empty graph');
    const out = this.transaction(() => {
      if (replace) {
        this.db.prepare('DELETE FROM nodes WHERE scope = ?').run(scope);
        this.db.prepare('DELETE FROM edges WHERE scope = ?').run(scope);
      }
      let nn = 0;
      for (const n of nodes) { this._insertNode(scope, n); nn++; }
      let ne = 0;
      for (const e of graph.edges ?? []) { if (this._insertEdge(scope, e)) ne++; }
      this._touch(scope);
      return { nodes: nn, edges: ne };
    });
    return out;
  }

  applyGraphDelta(scope, { nodes = [], edges = [] } = {}) {
    return this.transaction(() => {
      let nn = 0;
      for (const n of nodes) { this._insertNode(scope, n); nn++; }
      let ne = 0;
      for (const e of edges) { if (this._insertEdge(scope, e)) ne++; }
      this._touch(scope);
      return { nodes: nn, edges: ne };
    });
  }

  _insertMessage(scope, idx, m) {
    this.db.prepare(
      'INSERT OR REPLACE INTO messages(scope,idx,role,tm,text,src_id,turn,created_at) VALUES (?,?,?,?,?,?,?,?)',
    ).run(
      scope,
      idx,
      String(m.role ?? ''),
      String(m.tm ?? ''),
      String(m.text ?? ''),
      nullIfEmpty(m.src_id),
      Number.isFinite(Number(m.turn)) ? Number(m.turn) : null,
      Number.isFinite(Number(m.created_at)) ? Number(m.created_at) : null,
    );
  }

  _ensureMessageNoTx(scope, m) {
    const src = m.src_id === undefined || m.src_id === null ? '' : String(m.src_id);
    if (src) {
      const existing = this.db.prepare('SELECT idx FROM messages WHERE scope = ? AND src_id = ?').get(scope, src);
      if (existing) return existing.idx;
    }
    const next = Number(this.db.prepare('SELECT COALESCE(MAX(idx), 0) AS n FROM messages WHERE scope = ?').get(scope).n) + 1;
    this._insertMessage(scope, next, m);
    return next;
  }

  ensureMessage(scope, m) {
    return this.transaction(() => this._ensureMessageNoTx(scope, m));
  }

  appendMessages(scope, msgs) {
    return this.transaction(() => {
      const idxs = [];
      for (const m of msgs) idxs.push(this._ensureMessageNoTx(scope, m));
      return idxs;
    });
  }

  _insertMessageList(scope, msgs, startAt = 1) {
    let idx = startAt;
    for (const m of msgs) {
      this._insertMessage(scope, idx, m);
      idx++;
    }
    return idx - startAt;
  }

  saveMessages(scope, msgs, { replace = true } = {}) {
    return this.transaction(() => {
      if (replace) this.db.prepare('DELETE FROM messages WHERE scope = ?').run(scope);
      return replace ? this._insertMessageList(scope, msgs) : (() => {
        for (const m of msgs) this._ensureMessageNoTx(scope, m);
        return msgs.length;
      })();
    });
  }

  replaceScope(scope, graph, messages, { label = '' } = {}) {
    const nodes = (graph?.nodes ?? []).filter(n => n && n.id);
    if (nodes.length === 0) throw new Error('refusing to replace scope with an empty graph');
    return this.transaction(() => {
      this.db.prepare('DELETE FROM nodes WHERE scope = ?').run(scope);
      this.db.prepare('DELETE FROM edges WHERE scope = ?').run(scope);
      this.db.prepare('DELETE FROM messages WHERE scope = ?').run(scope);
      for (const n of nodes) this._insertNode(scope, n);
      for (const e of graph?.edges ?? []) this._insertEdge(scope, e);
      const nm = this._insertMessageList(scope, messages, 1);
      this._touch(scope);
      if (label) this.setMeta(`label:${scope}`, clip(label, 120));
      return { nodes: nodes.length, edges: (graph?.edges ?? []).length, messages: nm };
    });
  }

  deleteScope(scope, sessionId = null) {
    return this.transaction(() => {
      this.db.prepare('DELETE FROM nodes WHERE scope = ?').run(scope);
      this.db.prepare('DELETE FROM edges WHERE scope = ?').run(scope);
      this.db.prepare('DELETE FROM messages WHERE scope = ?').run(scope);
      for (const key of [`label:${scope}`, `updated:${scope}`, `backfill:${scope}`, `backfill_max_turn:${scope}`]) {
        this.db.prepare('DELETE FROM meta WHERE k = ?').run(key);
      }
      if (sessionId) this.db.prepare('DELETE FROM judged_turns WHERE session_id = ?').run(sessionId);
      return true;
    });
  }

  // ---- judge bookkeeping ----------------------------------------------

  claimTurn(sessionId, turn) {
    const res = this.db.prepare("INSERT OR IGNORE INTO judged_turns(session_id, turn, status, started_at) VALUES (?, ?, 'running', ?)").run(sessionId, turn, Date.now());
    return res.changes > 0;
  }

  finishTurn(sessionId, turn, status, error = null, model = null) {
    this.db.prepare('UPDATE judged_turns SET status = ?, finished_at = ?, error = ?, model = ? WHERE session_id = ? AND turn = ?')
      .run(status, Date.now(), error === null || error === undefined ? null : String(error).slice(0, 500), model, sessionId, turn);
  }

  resetStaleJudges() {
    try {
      this.db.prepare("UPDATE judged_turns SET status = 'failed', finished_at = ?, error = 'interrupted before completion' WHERE status = 'running'").run(Date.now());
    } catch { /* ignore */ }
  }

  lastJudgeError(scope) {
    const sessionId = String(scope ?? '').startsWith('dsh:') ? String(scope).slice(4) : null;
    if (!sessionId) return null;
    // Only surface a failure while it is the latest finished judge state; a
    // later successful turn should clear the stale red banner.
    const row = this.db.prepare(
      "SELECT turn, status, error, finished_at FROM judged_turns WHERE session_id = ? AND status IN ('done', 'failed', 'skipped') ORDER BY finished_at DESC, turn DESC LIMIT 1"
    ).get(sessionId);
    return row && row.status === 'failed'
      ? { turn: row.turn, status: row.status, error: row.error ?? '', finished_at: row.finished_at }
      : null;
  }

  getBackfillStatus(scope) {
    const raw = this.getMeta(`backfill:${scope}`);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
  }

  setBackfillStatus(scope, status) {
    this.setMeta(`backfill:${scope}`, JSON.stringify(status));
  }

  // ---- old-DB import ---------------------------------------------------

  importScopeFromExternalDb(sourcePath, sourceScope = '', targetScope, { replace = false } = {}) {
    const target = this.resolveScope(targetScope);
    if (!target) throw new Error('target scope is required');
    const source = resolve(sourcePath);
    if (!existsSync(source)) throw new Error(`source database not found: ${sourcePath}`);
    let targetReal = null;
    try { targetReal = realpathSync(this.file); } catch { /* ignore */ }
    let sourceReal = null;
    try { sourceReal = realpathSync(source); } catch { /* ignore */ }
    if (targetReal && sourceReal && targetReal === sourceReal) throw new Error('source database is the plugin database itself');
    const src = new DatabaseSync(source, { readOnly: true });
    try {
      const tables = new Set(src.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name));
      if (!tables.has('nodes')) throw new Error('source database has no nodes table');
      const scopes = new Set();
      for (const table of ['nodes', 'messages']) {
        if (!tables.has(table)) continue;
        for (const row of src.prepare(`SELECT DISTINCT scope FROM ${table}`).all()) scopes.add(row.scope);
      }
      let sc = sourceScope;
      if (!sc) {
        const names = [...scopes];
        if (names.length === 0) throw new Error('source database has no scopes');
        if (names.length > 1) throw new Error(`source database has multiple scopes (${names.slice(0, 8).join(', ')}); pass --scope`);
        sc = names[0];
      }
      if (!scopes.has(sc)) throw new Error(`source scope not found: ${sc}`);
      const nodes = src.prepare('SELECT * FROM nodes WHERE scope = ?').all(sc).map(row => ({
        id: row.id,
        type: row.type ?? 'topic',
        label: row.label ?? row.id,
        summary: row.summary ?? '',
        detail: row.detail ?? '',
        time: row.time ?? '',
        ev: row.ev ?? '',
        history: row.history ?? '[]',
      }));
      const edges = [];
      if (tables.has('edges')) {
        for (const row of src.prepare('SELECT * FROM edges WHERE scope = ?').all(sc)) {
          edges.push({ s: row.src ?? row.s, t: row.dst ?? row.t, rel: row.rel ?? '属于', ev: row.ev ?? '' });
        }
      }
      const messages = [];
      if (tables.has('messages')) {
        for (const row of src.prepare('SELECT * FROM messages WHERE scope = ? ORDER BY idx').all(sc)) {
          messages.push({
            idx: row.idx,
            role: row.role ?? '',
            tm: row.tm ?? '',
            text: row.text ?? '',
            src_id: row.src_id ?? null,
            turn: row.turn ?? null,
            created_at: row.created_at ?? null,
          });
        }
      }
      const targetHasData = Boolean(this.db.prepare('SELECT 1 AS x FROM nodes WHERE scope = ? LIMIT 1').get(target)
        ?? this.db.prepare('SELECT 1 AS x FROM messages WHERE scope = ? LIMIT 1').get(target));
      if (targetHasData && !replace) throw new Error('target scope already has memory; pass --replace to overwrite');
      let sourceLabel = null;
      if (tables.has('meta')) sourceLabel = src.prepare('SELECT v FROM meta WHERE k = ?').get(`label:${sc}`)?.v ?? null;
      const label = sourceLabel || sc;
      const result = this.transaction(() => {
        this.db.prepare('DELETE FROM nodes WHERE scope = ?').run(target);
        this.db.prepare('DELETE FROM edges WHERE scope = ?').run(target);
        this.db.prepare('DELETE FROM messages WHERE scope = ?').run(target);
        for (const n of nodes) this._insertNode(target, n);
        for (const e of edges) this._insertEdge(target, e);
        let idx = 1;
        for (const m of messages) {
          this._insertMessage(target, Number.isFinite(Number(m.idx)) ? Number(m.idx) : idx, m);
          idx++;
        }
        this._touch(target);
        this.setMeta(`label:${target}`, clip(label, 120));
        return { nodes: nodes.length, edges: edges.length, messages: messages.length, source_scope: sc, label };
      });
      return result;
    } finally {
      try { src.close(); } catch { /* ignore */ }
    }
  }

  /** Labels for the panel and tools: scope -> human label (topic name beats a generic "继续"). */
  labelOf(scope) {
    let label = this.getMeta(`label:${scope}`)
      || clip((this.db.prepare("SELECT text FROM messages WHERE scope = ? AND role IN ('human','user') ORDER BY idx LIMIT 1").get(scope)?.text ?? ''), 80)
      || scope;
    if (isGenericLabelText(label)) {
      const topic = this.db.prepare("SELECT label FROM nodes WHERE scope = ? AND type = 'topic' ORDER BY id LIMIT 1").get(scope);
      if (topic?.label) label = topic.label;
    }
    return label;
  }
}

export { SCHEMA, parseHistory };
