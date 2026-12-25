import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { Store } from '@topic-thread/core/store.js';
import { Settings } from '@topic-thread/core/settings.js';
import { buildContextForStore } from '@topic-thread/core/route.js';
import { defaultDbPath } from '@topic-thread/core/paths.js';
import { ingestTurn } from '@topic-thread/core/ingest.js';
import { judgeProviderFromEnv } from '@topic-thread/core/judge-provider.js';

const VERSION = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;

const USAGE = `topic-thread — local topic memory CLI

Usage:
  topic-thread route <question...> [--k N] [--scope S] [--json]
  topic-thread search <query...> [--limit N] [--scope S]
  topic-thread timeline [--date MM-DD] [--start MM-DD] [--end MM-DD] [--scope S]
  topic-thread get <node_id> [--scope S]
  topic-thread neighbors <node_id> [--depth 1|2] [--scope S]
  topic-thread evidence <node_id> [--scope S]
  topic-thread stats [--scope S]
  topic-thread scopes
  topic-thread import <graph.json> --scope <scope> [--replace]
  topic-thread ingest --scope S --turn N --user TEXT --assistant TEXT
  topic-thread doctor [--scope S]

Global options:
  --db <path>       SQLite file (default: $TOPIC_THREAD_DB_PATH or ~/.topic-thread/graph.db)
  --scope <scope>   Scope id, e.g. dsh:<sessionId>, claude:<sessionId>
  --json            JSON output for route
  --help, --version

Read-only commands never call a model. "import" writes a graph JSON into a scope.
"ingest" stores one user/assistant turn and calls the judge endpoint configured
by TOPIC_THREAD_JUDGE_BASE_URL / TOPIC_THREAD_JUDGE_MODEL (or OPENAI_BASE_URL).
`;

function out(value) {
  if (typeof value === 'string') process.stdout.write(value + '\n');
  else process.stdout.write(JSON.stringify(value, null, 2) + '\n');
}

function resolveScope(store, explicit) {
  if (explicit !== undefined && explicit !== null && String(explicit).trim() !== '') return String(explicit).trim();
  const scope = store.resolveScope();
  if (!scope) throw new Error('no scopes in this database yet');
  return scope;
}

function nonEmpty(value, name) {
  const text = String(value ?? '').trim();
  if (!text) throw new Error(`${name} is required`);
  return text;
}

function clampInt(value, fallback, min, max) {
  const n = Number(value);
  if (!Number.isInteger(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function help() {
  out(USAGE);
}

export async function main(argv = process.argv.slice(2)) {
  const parsed = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      db: { type: 'string' },
      scope: { type: 'string' },
      k: { type: 'string' },
      limit: { type: 'string' },
      depth: { type: 'string' },
      date: { type: 'string' },
      start: { type: 'string' },
      end: { type: 'string' },
      user: { type: 'string' },
      assistant: { type: 'string' },
      turn: { type: 'string' },
      json: { type: 'boolean', default: false },
      replace: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
      version: { type: 'boolean', default: false },
    },
  });
  const { values, positionals } = parsed;
  if (values.help) { help(); return 0; }
  if (values.version) { out(VERSION); return 0; }
  const command = positionals[0];
  if (!command) { help(); return 1; }

  let store;
  try {
    store = new Store(values.db ? values.db : defaultDbPath());
    switch (command) {
      case 'route': {
        const question = nonEmpty(positionals.slice(1).join(' '), 'question');
        const scope = resolveScope(store, values.scope);
        const settings = new Settings(store).get();
        const k = clampInt(values.k, settings.maxCards, 1, 5);
        const routed = buildContextForStore(store, scope, question, {
          k,
          budget: settings.maxInjectChars,
          supplement: 3,
          fallbackToMessages: settings.fallbackToMessages,
        });
        if (values.json) out({ scope, ...routed });
        else out(routed.context || '没有找到相关话题或原文。');
        break;
      }
      case 'search': {
        const query = nonEmpty(positionals.slice(1).join(' '), 'query');
        const scope = resolveScope(store, values.scope);
        out(store.search(scope, query, clampInt(values.limit, 10, 1, 20)));
        break;
      }
      case 'timeline': {
        const scope = resolveScope(store, values.scope);
        out(store.timeline(scope, { date: values.date ?? '', start: values.start ?? '', end: values.end ?? '' }));
        break;
      }
      case 'get': {
        const scope = resolveScope(store, values.scope);
        const id = nonEmpty(positionals[1], 'node_id');
        out(store.getNode(scope, id) ?? { error: 'not found', id, scope });
        break;
      }
      case 'neighbors': {
        const scope = resolveScope(store, values.scope);
        const id = nonEmpty(positionals[1], 'node_id');
        out(store.neighbors(scope, id, clampInt(values.depth, 1, 1, 2)));
        break;
      }
      case 'evidence': {
        const scope = resolveScope(store, values.scope);
        const id = nonEmpty(positionals[1], 'node_id');
        out(store.evidence(scope, id));
        break;
      }
      case 'stats': {
        if (values.scope) out(store.stats(resolveScope(store, values.scope)));
        else out(store.stats());
        break;
      }
      case 'scopes': {
        out(store.getScopes());
        break;
      }
      case 'doctor': {
        const scopes = store.getScopes();
        const scope = values.scope ? resolveScope(store, values.scope) : null;
        out({
          ok: true,
          db: store.file,
          scopes,
          settings: new Settings(store).get(),
          selected: scope ? store.stats(scope) : null,
        });
        break;
      }
      case 'ingest': {
        const scope = nonEmpty(values.scope, '--scope');
        const userText = nonEmpty(values.user, '--user');
        const assistantText = nonEmpty(values.assistant, '--assistant');
        const turn = Number(values.turn);
        if (!Number.isInteger(turn) || turn < 0) throw new Error('--turn must be a non-negative integer');
        const provider = judgeProviderFromEnv(store);
        const result = await ingestTurn(store, {
          scope,
          sessionId: scope,
          turn,
          users: [{ text: userText }],
          assistant: { text: assistantText },
          complete: provider.complete,
          model: provider.model,
        });
        out(result);
        break;
      }
      case 'import': {
        const file = nonEmpty(positionals[1], 'graph file');
        const scope = nonEmpty(values.scope, '--scope');
        const graph = JSON.parse(readFileSync(file, 'utf8'));
        if (!Array.isArray(graph.nodes)) throw new Error('graph JSON must contain a nodes array');
        const existing = store.loadGraph(scope);
        if (existing.nodes.length > 0 && !values.replace) throw new Error(`scope already has nodes: ${scope}; pass --replace to overwrite`);
        out({ scope, ...store.importGraph(scope, graph, { replace: true }) });
        break;
      }
      case 'backfill': {
        throw new Error('backfill needs a host session log; it is not provided by the standalone Node CLI in this pre-release');
      }
      default:
        throw new Error(`unknown command: ${command}`);
    }
    return 0;
  } catch (error) {
    process.stderr.write(`topic-thread: ${String(error?.message ?? error)}\n`);
    return 1;
  } finally {
    try { store?.close(); } catch { /* ignore */ }
  }
}
