import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Store } from '@topic-thread/core/store.js';
import { Settings } from '@topic-thread/core/settings.js';
import { buildContextForStore } from '@topic-thread/core/route.js';
import { ingestTurn } from '@topic-thread/core/ingest.js';
import { judgeProviderFromEnv } from '@topic-thread/core/judge-provider.js';

const VERSION = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
const DEFAULT_PROTOCOL_VERSION = '2024-11-05';

const scopeProp = {
  type: 'string',
  description: 'Optional scope id, e.g. dsh:<sessionId>. Defaults to the server --scope or the only scope in the database.',
};

const TOOLS = [
  {
    name: 'topic_route',
    description: 'Route a question to 1–2 topic cards from the local topic graph. Read-only, no model call. Use topic_evidence for original messages.',
    inputSchema: {
      type: 'object',
      properties: {
        question: { type: 'string', description: 'The question or recall text to route.' },
        k: { type: 'integer', description: 'Number of topic cards (1–5).' },
        scope: scopeProp,
      },
      required: ['question'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'topic_search',
    description: 'Search topic/event/fact/decision nodes by token overlap. Read-only.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search text.' },
        limit: { type: 'integer', description: 'Maximum results (1–20; default 10).' },
        scope: scopeProp,
      },
      required: ['query'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'topic_timeline',
    description: 'List event/fact/decision nodes for a date (MM-DD) or range. Read-only.',
    inputSchema: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'Exact MM-DD date; optional.' },
        start: { type: 'string', description: 'Range start MM-DD; optional.' },
        end: { type: 'string', description: 'Range end MM-DD; optional.' },
        scope: scopeProp,
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'topic_get',
    description: 'Get one node (topic/event/fact/decision) by id. Read-only.',
    inputSchema: {
      type: 'object',
      properties: {
        node_id: { type: 'string', description: 'Node id, for example T1, E2, F3, D4.' },
        scope: scopeProp,
      },
      required: ['node_id'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'topic_neighbors',
    description: 'Get the neighbors and edges of a node (depth 1–2). Read-only.',
    inputSchema: {
      type: 'object',
      properties: {
        node_id: { type: 'string', description: 'Node id.' },
        depth: { type: 'integer', description: 'Neighborhood depth (1 or 2; default 1).' },
        scope: scopeProp,
      },
      required: ['node_id'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'topic_evidence',
    description: 'Return the original conversation messages referenced by a node (its #idx evidence). Read-only.',
    inputSchema: {
      type: 'object',
      properties: {
        node_id: { type: 'string', description: 'Node id.' },
        scope: scopeProp,
      },
      required: ['node_id'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'topic_stats',
    description: 'Show node/edge/message counts for a scope (or for all scopes when no scope is known). Read-only.',
    inputSchema: {
      type: 'object',
      properties: { scope: scopeProp },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true },
  },
];


const WRITE_TOOLS = [
  {
    name: 'topic_ingest',
    description: 'Store one completed user/assistant turn in a scope and run the configured judge. Write tool: disabled unless the server is started with --allow-write. Requires TOPIC_THREAD_JUDGE_BASE_URL (or OPENAI_BASE_URL) and a model.',
    inputSchema: {
      type: 'object',
      properties: {
        scope: scopeProp,
        user_text: { type: 'string', description: 'The real user message for this turn.' },
        assistant_text: { type: 'string', description: 'The final assistant answer for this turn.' },
        turn: { type: 'integer', description: 'Turn number within the session (non-negative).' },
        session_id: { type: 'string', description: 'Optional stable session id for judge idempotency; defaults to scope.' },
      },
      required: ['user_text', 'assistant_text', 'turn'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false },
  },
];

function jsonText(value) {
  try { return JSON.stringify(value, null, 2); } catch { return String(value); }
}

function resolveScope(store, args, defaultScope) {
  const explicit = args?.scope;
  if (typeof explicit === 'string' && explicit.trim()) return explicit.trim();
  if (typeof defaultScope === 'string' && defaultScope.trim()) return defaultScope.trim();
  const scope = store.resolveScope();
  if (!scope) throw new Error('no topic memory is stored yet; use --scope or create a graph first');
  return scope;
}

function clampInt(value, fallback, min, max) {
  const n = Number(value);
  if (!Number.isInteger(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

/** Execute one read-only tool. Throws for validation/scope errors. */
export async function callTool(store, name, args = {}, { defaultScope = '', version = VERSION, allowWrite = false } = {}) {
  const a = args && typeof args === 'object' ? args : {};
  switch (name) {
    case 'topic_route': {
      const question = String(a.question ?? '').trim();
      if (!question) throw new Error('question is required');
      const scope = resolveScope(store, a, defaultScope);
      const settings = new Settings(store).get();
      const routed = buildContextForStore(store, scope, question, {
        k: clampInt(a.k, settings.maxCards, 1, 5),
        budget: settings.maxInjectChars,
        supplement: 3,
        fallbackToMessages: settings.fallbackToMessages,
      });
      return routed.context || '没有找到相关话题或原文。';
    }
    case 'topic_search': {
      const query = String(a.query ?? '').trim();
      if (!query) throw new Error('query is required');
      return jsonText(store.search(resolveScope(store, a, defaultScope), query, clampInt(a.limit, 10, 1, 20)));
    }
    case 'topic_timeline': {
      const scope = resolveScope(store, a, defaultScope);
      return jsonText(store.timeline(scope, { date: String(a.date ?? ''), start: String(a.start ?? ''), end: String(a.end ?? '') }));
    }
    case 'topic_get': {
      const id = String(a.node_id ?? '').trim();
      if (!id) throw new Error('node_id is required');
      const scope = resolveScope(store, a, defaultScope);
      return jsonText(store.getNode(scope, id) ?? { error: 'not found', id, scope });
    }
    case 'topic_neighbors': {
      const id = String(a.node_id ?? '').trim();
      if (!id) throw new Error('node_id is required');
      const scope = resolveScope(store, a, defaultScope);
      return jsonText(store.neighbors(scope, id, clampInt(a.depth, 1, 1, 2)));
    }
    case 'topic_evidence': {
      const id = String(a.node_id ?? '').trim();
      if (!id) throw new Error('node_id is required');
      const scope = resolveScope(store, a, defaultScope);
      return jsonText(store.evidence(scope, id));
    }
    case 'topic_stats': {
      try {
        return jsonText(store.stats(resolveScope(store, a, defaultScope)));
      } catch {
        return jsonText(store.stats());
      }
    }
    case 'topic_ingest': {
      if (!allowWrite) throw new Error('write tools are disabled; start the MCP server with --allow-write');
      const userText = String(a.user_text ?? '').trim();
      const assistantText = String(a.assistant_text ?? '').trim();
      const turn = Number(a.turn);
      if (!userText || !assistantText) throw new Error('user_text and assistant_text are required');
      if (!Number.isInteger(turn) || turn < 0) throw new Error('turn must be a non-negative integer');
      const scope = resolveScope(store, a, defaultScope);
      const provider = judgeProviderFromEnv(store);
      const result = await ingestTurn(store, {
        scope,
        sessionId: typeof a.session_id === 'string' && a.session_id.trim() ? a.session_id.trim() : scope,
        turn,
        users: [{ text: userText }],
        assistant: { text: assistantText },
        complete: provider.complete,
        model: provider.model,
      });
      return jsonText(result);
    }
    default:
      throw new Error(`unknown tool: ${name}`);
  }
}

function ok(id, result) {
  return { jsonrpc: '2.0', id, result };
}

function rpcError(id, code, message) {
  return { jsonrpc: '2.0', id: id ?? null, error: { code, message } };
}

/** Build a JSON-RPC handler around a Store. Useful for tests and embedding. */
export function createRpcHandler(store, { defaultScope = '', version = VERSION, allowWrite = false } = {}) {
  return async function handleMessage(message) {
    if (!message || typeof message !== 'object' || message.jsonrpc !== '2.0' || typeof message.method !== 'string') {
      return rpcError(message?.id, -32600, 'Invalid Request');
    }
    const { id, method, params } = message;
    const isNotification = id === undefined || id === null;
    switch (method) {
      case 'initialize': {
        const requested = params?.protocolVersion;
        return ok(id, {
          protocolVersion: typeof requested === 'string' && requested ? requested : DEFAULT_PROTOCOL_VERSION,
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: 'topic-thread', version },
        });
      }
      case 'notifications/initialized':
      case 'notifications/cancelled':
        return null;
      case 'ping':
        return ok(id, {});
      case 'tools/list':
        return ok(id, { tools: allowWrite ? [...TOOLS, ...WRITE_TOOLS] : TOOLS });
      case 'tools/call': {
        if (!params || typeof params.name !== 'string') return rpcError(id, -32602, 'tools/call requires params.name');
        try {
          const text = await callTool(store, params.name, params.arguments ?? {}, { defaultScope, version, allowWrite });
          return ok(id, { content: [{ type: 'text', text }], isError: false });
        } catch (error) {
          return ok(id, { content: [{ type: 'text', text: `Error: ${String(error?.message ?? error)}` }], isError: true });
        }
      }
      case 'resources/list':
        return ok(id, { resources: [] });
      case 'resources/templates/list':
        return ok(id, { resourceTemplates: [] });
      case 'prompts/list':
        return ok(id, { prompts: [] });
      default:
        if (isNotification) return null;
        return rpcError(id, -32601, `Method not found: ${method}`);
    }
  };
}

export { TOOLS, WRITE_TOOLS };

/** Serve newline-delimited JSON-RPC over stdio until stdin closes. */
export async function serveStdio({ dbPath, defaultScope = '', input = process.stdin, output = process.stdout, debug = () => {}, allowWrite = false } = {}) {
  const store = new Store(dbPath);
  const handle = createRpcHandler(store, { defaultScope, allowWrite });
  const write = (value) => output.write(JSON.stringify(value) + '\n');
  const rl = createInterface({ input, crlfDelay: Infinity });
  try {
    for await (const line of rl) {
      const text = line.trim();
      if (!text) continue;
      let message;
      try {
        message = JSON.parse(text);
      } catch {
        write(rpcError(null, -32700, 'Parse error'));
        continue;
      }
      try {
        const response = await handle(message);
        if (response) write(response);
      } catch (error) {
        debug(String(error?.message ?? error));
        if (message && message.id !== undefined) write(rpcError(message.id, -32603, 'Internal error'));
      }
    }
  } finally {
    store.close();
  }
  return 0;
}
