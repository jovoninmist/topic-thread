/**
 * Loopback-only HTTP API for the browser panel. The Client is a native React
 * slot; this module only serves JSON for graph, timeline, search, evidence,
 * settings, and a small judge connectivity test.
 */
import { DEFAULT_SETTINGS } from '@topic-thread/core/settings.js';

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const TRUSTED_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1']);

function isLoopbackRequest(req) {
  const address = req.socket?.remoteAddress ?? '';
  return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1';
}

function bareHostname(host) {
  const h = String(host).toLowerCase();
  return h.startsWith('[') && h.endsWith(']') ? h.slice(1, -1) : h;
}

function hostnameOf(host) {
  const h = String(host).trim().toLowerCase();
  if (h.startsWith('[')) {
    const end = h.indexOf(']');
    return end === -1 ? h : h.slice(1, end);
  }
  const colon = h.lastIndexOf(':');
  return colon === -1 ? h : h.slice(0, colon);
}

function portOf(host) {
  const h = String(host).trim().toLowerCase();
  if (h.startsWith('[')) {
    const end = h.indexOf(']');
    return end === -1 ? null : (h.slice(end + 1).startsWith(':') ? h.slice(end + 2) || null : null);
  }
  const colon = h.lastIndexOf(':');
  return colon === -1 ? null : h.slice(colon + 1) || null;
}

function effectivePort(url) {
  if (url.port !== '') return url.port;
  return url.protocol === 'https:' ? '443' : '80';
}

function isTrustedOrigin(origin, expectedPort) {
  try {
    const url = new URL(origin);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
    if (!TRUSTED_HOSTNAMES.has(bareHostname(url.hostname))) return false;
    return expectedPort === null || effectivePort(url) === expectedPort;
  } catch {
    return false;
  }
}

/** Loopback + Host + Origin guard copied from the local DSH plugin practice. */
export function isTrustedRequest(req) {
  if (req.headers['x-forwarded-for'] !== undefined || req.headers.forwarded !== undefined) return false;
  if (!isLoopbackRequest(req)) return false;
  const host = req.headers.host;
  if (typeof host !== 'string' || host.trim() === '') return true;
  if (!TRUSTED_HOSTNAMES.has(hostnameOf(host))) return false;
  const origin = req.headers.origin;
  if (typeof origin === 'string' && origin.trim() !== '' && !isTrustedOrigin(origin, portOf(host))) return false;
  return true;
}

function sendJson(res, status, value) {
  const body = Buffer.from(JSON.stringify(value), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

async function readJson(req, cap = 65536) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > cap) throw new HttpError(413, 'request body too large');
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  if (text.trim() === '') return {};
  try { return JSON.parse(text); } catch { throw new HttpError(422, 'request body is not valid JSON'); }
}

function resolveApiScope(store, scope) {
  const raw = String(scope ?? '').trim();
  if (raw === '') return store.resolveScope('');
  if (store.getScopes().some(x => x.scope === raw)) return raw;
  const prefixed = store.scopeForSession(raw);
  if (store.getScopes().some(x => x.scope === prefixed)) return prefixed;
  return raw;
}

function capGraph(graph, maxNodes = 600, maxEdges = 1500) {
  let nodes = graph.nodes;
  let truncated = false;
  if (nodes.length > maxNodes) {
    const topics = nodes.filter(n => n.type === 'topic').slice(0, maxNodes);
    const others = nodes.filter(n => n.type !== 'topic').sort((a, b) => String(b.time || '').localeCompare(String(a.time || '')));
    const keep = [...topics];
    for (const n of others) {
      if (keep.length >= maxNodes) break;
      keep.push(n);
    }
    nodes = keep;
    truncated = true;
  }
  const ids = new Set(nodes.map(n => n.id));
  let edges = graph.edges.filter(e => ids.has(e.s) && ids.has(e.t));
  if (edges.length > maxEdges) { edges = edges.slice(0, maxEdges); truncated = true; }
  return { nodes, edges, truncated, totalNodes: graph.nodes.length, totalEdges: graph.edges.length };
}

export function createApiHandler(runtime) {
  const { store, settings } = runtime;

  return async function handler(req, res) {
    try {
      if (!isTrustedRequest(req)) {
        sendJson(res, 403, { error: { message: 'forbidden: local DSH page only' } });
        return;
      }
      const url = new URL(req.url ?? '/', 'http://localhost');
      const path = url.pathname;
      const scopeParam = url.searchParams.get('scope') ?? '';

      if (req.method === 'GET') {
        if (path === '/topic-threads/api/scopes') {
          sendJson(res, 200, { scopes: store.getScopes(), dbPath: runtime.dbPath, version: runtime.version });
          return;
        }
        if (path === '/topic-threads/api/graph') {
          const scope = resolveApiScope(store, scopeParam);
          if (!scope) throw new HttpError(404, 'no topic memory is stored yet');
          const graph = store.loadGraph(scope);
          const capped = capGraph(graph);
          sendJson(res, 200, {
            scope,
            label: store.labelOf(scope),
            ...capped,
            stats: { nodes: graph.nodes.length, edges: graph.edges.length, messages: store.loadMessages(scope).length },
          });
          return;
        }
        if (path === '/topic-threads/api/timeline') {
          const scope = resolveApiScope(store, scopeParam);
          if (!scope) throw new HttpError(404, 'no topic memory is stored yet');
          const nodes = store.timeline(scope, {
            date: url.searchParams.get('date') ?? '',
            start: url.searchParams.get('start') ?? '',
            end: url.searchParams.get('end') ?? '',
          }).slice(0, 1000);
          sendJson(res, 200, { scope, label: store.labelOf(scope), nodes });
          return;
        }
        if (path === '/topic-threads/api/search') {
          const scope = resolveApiScope(store, scopeParam);
          if (!scope) throw new HttpError(404, 'no topic memory is stored yet');
          const q = url.searchParams.get('q') ?? '';
          const limit = Math.max(1, Math.min(50, Number(url.searchParams.get('limit') ?? 20) || 20));
          sendJson(res, 200, { scope, query: q, nodes: store.search(scope, q, limit) });
          return;
        }
        if (path === '/topic-threads/api/evidence') {
          const scope = resolveApiScope(store, scopeParam);
          if (!scope) throw new HttpError(404, 'no topic memory is stored yet');
          const id = url.searchParams.get('id') ?? '';
          if (!id) throw new HttpError(400, 'id is required');
          sendJson(res, 200, store.evidence(scope, id));
          return;
        }
        if (path === '/topic-threads/api/settings') {
          const out = {
            settings: settings.get(),
            defaults: DEFAULT_SETTINGS,
            dbPath: runtime.dbPath,
            version: runtime.version,
            scopeCount: store.getScopes().length,
          };
          if (scopeParam) {
            const scope = resolveApiScope(store, scopeParam);
            if (scope) {
              out.backfill = store.getBackfillStatus(scope);
              out.lastJudgeError = store.lastJudgeError(scope);
            }
          }
          sendJson(res, 200, out);
          return;
        }
        if (path === '/topic-threads/api/status') {
          const scope = resolveApiScope(store, scopeParam);
          if (!scope) throw new HttpError(404, 'no topic memory is stored yet');
          sendJson(res, 200, { scope, backfill: store.getBackfillStatus(scope), lastJudgeError: store.lastJudgeError(scope) });
          return;
        }
        sendJson(res, 404, { error: { message: 'not found' } });
        return;
      }

      if (req.method === 'POST') {
        if (path === '/topic-threads/api/settings') {
          const body = await readJson(req);
          const patch = body && typeof body === 'object' && !Array.isArray(body) && body.patch && typeof body.patch === 'object'
            ? body.patch
            : body;
          let next;
          try { next = settings.update(patch); } catch (error) { throw new HttpError(400, String(error?.message ?? error)); }
          sendJson(res, 200, { ok: true, settings: next });
          return;
        }
        if (path === '/topic-threads/api/test-judge') {
          const started = Date.now();
          try {
            const text = await runtime.complete({
              prompt: '你是连通性测试。只回复 JSON：{"ok":true}',
              maxTokens: 120,
              timeoutMs: 30000,
            });
            sendJson(res, 200, { ok: true, text, latencyMs: Date.now() - started });
          } catch (error) {
            sendJson(res, 200, { ok: false, error: String(error?.message ?? error), latencyMs: Date.now() - started });
          }
          return;
        }
        sendJson(res, 404, { error: { message: 'not found' } });
        return;
      }

      sendJson(res, 405, { error: { message: 'method not allowed' } });
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      try {
        sendJson(res, status, { error: { message: String(error?.message ?? error) } });
      } catch {
        try { res.end(); } catch { /* ignore */ }
      }
    }
  };
}

export function registerApi(runtime) {
  const { ctx } = runtime;
  ctx.inject(['webServer'], (sctx) => {
    const webserver = sctx.get('webServer') ?? sctx.webServer;
    if (!webserver || typeof webserver.register !== 'function') return;
    const handler = createApiHandler(runtime);
    sctx.effect(() => {
      const dispose = webserver.register({ kind: 'prefix', path: '/topic-threads', handler });
      return () => {
        try {
          if (typeof dispose === 'function') dispose();
          else if (dispose && typeof dispose.dispose === 'function') dispose.dispose();
        } catch { /* ignore */ }
      };
    }, 'topic-threads: web routes');
  });
}

export { capGraph, resolveApiScope };
