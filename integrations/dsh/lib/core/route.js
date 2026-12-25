/**
 * Question -> 1-2 topic cards. Pure local routing: date matching, TF-IDF topic
 * ranking, children/cross-topic edges, a small supplement, and a raw-message
 * fallback when no topic matches. No model calls.
 */
import { TYPE_CN, detectDate } from './util.js';
import { idfTable, overlapScore, toks } from './score.js';

function fmtNode(n, prefix = '- ', withDetail = true) {
  const t = TYPE_CN[n.type] ?? n.type ?? '';
  let s = `${prefix}[${t}] ${n.label ?? ''}（${n.time ?? ''}）：${n.summary ?? ''}`;
  if (withDetail && n.detail) s += `；详情：${n.detail}`;
  return s;
}

function nodeText(n) {
  return `${n.label ?? ''} ${n.summary ?? ''} ${n.detail ?? ''}`;
}

/** Rank topic nodes by shared-token IDF with the question. */
export function routeTopics(graph, question, k = 2) {
  const topics = (graph.nodes ?? []).filter(n => n.type === 'topic');
  if (topics.length === 0) return [];
  const docs = topics.map(t => new Set(toks(nodeText(t))));
  const idf = idfTable(docs);
  const qt = new Set(toks(question));
  const scored = topics.map((t, i) => ({ t, score: overlapScore(qt, docs[i], idf), i }));
  scored.sort((a, b) => b.score - a.score || a.i - b.i);
  return scored.slice(0, Math.max(1, Number(k) || 2)).filter(x => x.score > 0).map(x => x.t);
}

/**
 * Build the context for a question.
 * @param {{graph: object, question: string, k?: number, budget?: number,
 *          supplement?: number, loadMessages?: (() => Array<object>) | null}} input
 */
export function buildContext({ graph, question, k = 2, budget = 18000, supplement = 3, loadMessages = null }) {
  const nodes = graph?.nodes ?? [];
  const edges = graph?.edges ?? [];
  const nmap = new Map(nodes.map(n => [n.id, n]));
  const qt = new Set(toks(question));
  const parts = [];
  const seen = new Set();
  const date = detectDate(question);
  const dayIds = new Set();

  if (date) {
    const day = nodes.filter(n => n.type !== 'topic' && String(n.time ?? '').startsWith(date));
    if (day.length > 0) {
      parts.push(`【${date} 当日的节点】`);
      for (const n of day) {
        parts.push(fmtNode(n));
        seen.add(n.id);
        dayIds.add(n.id);
      }
    }
  }

  let tops = [];
  if (dayIds.size > 0) {
    const cnt = new Map();
    for (const e of edges) {
      if (e.rel !== '属于' || !dayIds.has(e.s)) continue;
      const t = nmap.get(e.t);
      if (t && t.type === 'topic') cnt.set(e.t, (cnt.get(e.t) ?? 0) + 1);
    }
    const topIds = [...cnt.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, Math.max(1, Number(k) || 2)).map(([id]) => id);
    tops = topIds.map(id => nmap.get(id)).filter(Boolean);
  }
  if (tops.length === 0) tops = routeTopics(graph, question, k);

  let fallback = null;
  if (tops.length === 0 && typeof loadMessages === 'function') {
    let msgs = [];
    try { msgs = loadMessages() ?? []; } catch { msgs = []; }
    if (msgs.length > 0) {
      const docs = msgs.map(m => new Set(toks(m.text ?? '')));
      const idf = idfTable(docs);
      const scored = docs.map((d, i) => ({ score: overlapScore(qt, d, idf), i }));
      scored.sort((a, b) => b.score - a.score || a.i - b.i);
      const picked = scored.slice(0, 5).filter(x => x.score > 0).map(x => msgs[x.i]);
      if (picked.length > 0) {
        parts.push('【原文证据（未命中话题，回退检索原始消息）】');
        for (const m of picked) {
          parts.push(`- [${m.tm ?? ''}] ${m.role ?? ''}: ${String(m.text ?? '').slice(0, 600)}`);
        }
        fallback = 'messages';
      }
    }
  }

  for (const t of tops) {
    parts.push(`■ 话题：${t.label ?? ''}（${t.time ?? ''}）\n   ${t.summary ?? ''}`);
    for (const e of edges) {
      if (e.rel !== '属于' || e.t !== t.id) continue;
      const c = nmap.get(e.s);
      if (c && !seen.has(c.id)) {
        seen.add(c.id);
        parts.push('   ' + fmtNode(c));
      }
    }
    for (const e of edges) {
      if (e.rel === '属于') continue;
      if (e.s !== t.id && e.t !== t.id) continue;
      const o = nmap.get(e.s === t.id ? e.t : e.s);
      if (o) parts.push(`   ↔ ${e.rel}：${o.label ?? ''}`);
    }
  }

  const rest = nodes
    .filter(n => n.id && !seen.has(n.id) && n.type !== 'topic')
    .map(n => {
      const tokens = new Set(toks(nodeText(n)));
      return { n, hits: [...qt].filter(w => tokens.has(w)).length };
    })
    .filter(x => x.hits > 0)
    .sort((a, b) => b.hits - a.hits);
  for (const { n } of rest.slice(0, supplement)) {
    parts.push(fmtNode(n, '- [补充] '));
  }

  const context = parts.join('\n').slice(0, budget);
  return {
    context,
    topics: tops.map(t => ({ id: t.id, label: t.label, summary: t.summary })),
    date,
    chars: context.length,
    fallback,
  };
}

/** Convenience wrapper used by the plugin; loads messages only for fallback. */
export function buildContextForStore(store, scope, question, { k = 2, budget = 18000, supplement = 3, fallbackToMessages = true } = {}) {
  const graph = store.loadGraph(scope);
  return buildContext({
    graph,
    question,
    k,
    budget,
    supplement,
    loadMessages: fallbackToMessages ? () => store.loadMessages(scope) : null,
  });
}
