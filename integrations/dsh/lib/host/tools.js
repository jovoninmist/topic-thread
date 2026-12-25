/**
 * Model-facing read-only tools. Definitions use raw JSON Schema so the bundle
 * needs no imports from shipped Harness packages; the tool service does the
 * registration and output validation.
 */
import { buildContextForStore } from '@topic-thread/core/route.js';

function jsonText(value) {
  try { return JSON.stringify(value, null, 2); } catch { return String(value); }
}

function textTool({ name, description, parameters, execute }) {
  return {
    name,
    description,
    parameters: {
      type: 'object',
      properties: parameters?.properties ?? {},
      required: parameters?.required ?? [],
      additionalProperties: false,
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: String(value ?? '') }],
    },
    async execute(args, exec) {
      if (exec?.signal?.aborted) throw new Error('aborted');
      return execute(args ?? {}, exec ?? {});
    },
  };
}

function scopeParam() {
  return {
    type: 'string',
    description: 'Optional scope id; defaults to the current conversation. Use only when the user explicitly names another stored conversation.',
  };
}

function resolveScope(runtime, exec, explicit) {
  const { store } = runtime;
  if (typeof explicit === 'string' && explicit.trim() !== '') {
    const s = explicit.trim();
    const scopes = store.getScopes();
    if (scopes.some(x => x.scope === s)) return s;
    const prefixed = store.scopeForSession(s);
    if (scopes.some(x => x.scope === prefixed)) return prefixed;
    return s;
  }
  const sid = exec?.agent?.session?.id;
  if (sid) return store.scopeForSession(sid);
  const scopes = store.getScopes();
  if (scopes.length === 1) return scopes[0].scope;
  if (scopes.length === 0) throw new Error('no topic memory is stored yet');
  throw new Error(`multiple scopes; pass scope explicitly (${scopes.slice(0, 8).map(x => x.scope).join(', ')})`);
}

export function registerTools(runtime) {
  const { ctx, store, settings } = runtime;
  ctx.inject(['tools'], (sctx) => {
    const tools = [
      textTool({
        name: 'topic_route',
        description: 'Route a question to 1–2 topic cards from the local topic graph of the current conversation. Read-only, no model call. Use topic_evidence for original messages.',
        parameters: {
          properties: {
            question: { type: 'string', description: 'The question or recall text to route.' },
            k: { type: 'integer', description: 'Number of topic cards (1–5); defaults to the plugin setting.' },
            scope: scopeParam(),
          },
          required: ['question'],
        },
        execute: (args, exec) => {
          const question = String(args.question ?? '').trim();
          if (!question) throw new Error('question is required');
          const s = settings.get();
          const k = Math.max(1, Math.min(5, Number.isInteger(args.k) ? args.k : s.maxCards));
          const scope = resolveScope(runtime, exec, args.scope);
          const routed = buildContextForStore(store, scope, question, {
            k,
            budget: s.maxInjectChars,
            supplement: 3,
            fallbackToMessages: s.fallbackToMessages,
          });
          return routed.context || '没有找到相关话题或原文。';
        },
      }),
      textTool({
        name: 'topic_search',
        description: 'Search topic/event/fact/decision nodes of the current conversation by token overlap. Read-only.',
        parameters: {
          properties: {
            query: { type: 'string', description: 'Search text.' },
            limit: { type: 'integer', description: 'Maximum results (1–20; default 10).' },
            scope: scopeParam(),
          },
          required: ['query'],
        },
        execute: (args, exec) => {
          const query = String(args.query ?? '').trim();
          if (!query) throw new Error('query is required');
          const scope = resolveScope(runtime, exec, args.scope);
          const limit = Math.max(1, Math.min(20, Number.isInteger(args.limit) ? args.limit : 10));
          return jsonText(store.search(scope, query, limit));
        },
      }),
      textTool({
        name: 'topic_timeline',
        description: 'List event/fact/decision nodes for a date (MM-DD) or range in the current conversation. Read-only.',
        parameters: {
          properties: {
            date: { type: 'string', description: 'Exact MM-DD date; optional.' },
            start: { type: 'string', description: 'Range start MM-DD; optional.' },
            end: { type: 'string', description: 'Range end MM-DD; optional.' },
            scope: scopeParam(),
          },
        },
        execute: (args, exec) => {
          const scope = resolveScope(runtime, exec, args.scope);
          return jsonText(store.timeline(scope, {
            date: String(args.date ?? ''),
            start: String(args.start ?? ''),
            end: String(args.end ?? ''),
          }));
        },
      }),
      textTool({
        name: 'topic_get',
        description: 'Get one node (topic/event/fact/decision) by id from the current conversation. Read-only.',
        parameters: {
          properties: {
            node_id: { type: 'string', description: 'Node id, for example T1, E2, F3, D4.' },
            scope: scopeParam(),
          },
          required: ['node_id'],
        },
        execute: (args, exec) => {
          const scope = resolveScope(runtime, exec, args.scope);
          const node = store.getNode(scope, String(args.node_id ?? ''));
          return jsonText(node ?? { error: 'not found', id: args.node_id, scope });
        },
      }),
      textTool({
        name: 'topic_neighbors',
        description: 'Get the neighbors and edges of a node (depth 1–2) from the current conversation. Read-only.',
        parameters: {
          properties: {
            node_id: { type: 'string', description: 'Node id.' },
            depth: { type: 'integer', description: 'Neighborhood depth (1 or 2); default 1.' },
            scope: scopeParam(),
          },
          required: ['node_id'],
        },
        execute: (args, exec) => {
          const scope = resolveScope(runtime, exec, args.scope);
          const depth = Math.max(1, Math.min(2, Number.isInteger(args.depth) ? args.depth : 1));
          return jsonText(store.neighbors(scope, String(args.node_id ?? ''), depth));
        },
      }),
      textTool({
        name: 'topic_evidence',
        description: 'Return the original conversation messages referenced by a node (its #idx evidence). Read-only.',
        parameters: {
          properties: {
            node_id: { type: 'string', description: 'Node id.' },
            scope: scopeParam(),
          },
          required: ['node_id'],
        },
        execute: (args, exec) => {
          const scope = resolveScope(runtime, exec, args.scope);
          return jsonText(store.evidence(scope, String(args.node_id ?? '')));
        },
      }),
      textTool({
        name: 'topic_stats',
        description: 'Show node/edge/message counts for the current conversation (or for all scopes when no scope is known). Read-only.',
        parameters: {
          properties: { scope: scopeParam() },
        },
        execute: (args, exec) => {
          try {
            const scope = resolveScope(runtime, exec, args.scope);
            return jsonText(store.stats(scope));
          } catch {
            return jsonText(store.stats());
          }
        },
      }),
    ];
    sctx.effect(() => {
      const disposers = [];
      for (const tool of tools) {
        try { disposers.push(sctx.tools.register(tool)); } catch (error) {
          runtime.logWarn(`tool ${tool.name} registration failed: ${String(error?.message ?? error)}`);
        }
      }
      return () => {
        for (const dispose of disposers) { try { dispose(); } catch { /* ignore */ } }
      };
    }, 'topic-threads: tools');
  });
}
