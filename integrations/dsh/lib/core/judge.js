/**
 * Per-turn judge: prompt construction, strict result parsing, and graph merge.
 * The judge is allowed to skip a turn; invalid output must never create a topic.
 */
import { clip, maxNumericId, normLabel, parseJson, scrubClip, TYPE_PREFIX } from './util.js';

export const JUDGE_PROMPT = `你是会话的话题判官。只输出一个 JSON 对象，不要解释。
现有话题目录（id｜标题｜摘要）：
{topics}

本轮对话：
用户：{user}
助手：{assistant}

输出结构：
{"topic_id":"目录中的 id，或 __new__，或 __skip__",
 "new_label":"新话题短名（仅 __new__ 时，<=12字）",
 "topic_summary":"该话题的一句话摘要（可选；已有话题有新信息时也填）",
 "topic_update":"本轮新增的一句话信息（可选）",
 "decisions":[{"label":"<=16字","detail":"关键内容<=80字"}],
 "facts":[{"label":"<=16字","detail":"关键内容<=80字"}],
 "confidence":0.0}

规则：
1) topic_id 只能从目录中选现有 id、__new__、__skip__；寒暄/没有可记信息时用 __skip__。
2) 只有确实出现新话题时才用 __new__，new_label 必填；已有话题不要重复新建。
3) 只提取本轮明确出现的决定/事实，不要猜测；没有就给空数组。
4) detail 里绝不能放密码/token/密钥；不确定就省略。`;

function normalizeItems(value, limit = 3) {
  const out = [];
  if (!Array.isArray(value)) return out;
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const label = scrubClip(item.label ?? '', 30).trim();
    const detail = scrubClip(item.detail ?? '', 300).trim();
    if (!label) continue;
    out.push({ label, detail });
    if (out.length >= limit) break;
  }
  return out;
}

export function buildJudgePrompt({ userText, assistantText, topics = [] }) {
  const lines = topics.slice(0, 80).map(t => `${t.id}｜${t.label ?? ''}｜${clip(t.summary ?? '', 60)}`);
  const values = {
    topics: lines.length ? lines.join('\n') : '（无）',
    user: String(userText ?? '').slice(0, 2000),
    assistant: String(assistantText ?? '').slice(0, 3000),
  };
  return JUDGE_PROMPT.replace(/\{(topics|user|assistant)\}/g, (_m, key) => values[key] ?? '');
}

/** Parse the judge JSON. Returns null for unusable output. */
export function parseJudgeResult(text) {
  const parsed = parseJson(text);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const topicId = String(parsed.topic_id ?? '').trim();
  if (!topicId) return null;
  const confidence = Number(parsed.confidence);
  return {
    topic_id: topicId,
    new_label: scrubClip(parsed.new_label ?? '', 30).trim(),
    topic_summary: scrubClip(parsed.topic_summary ?? '', 200).trim(),
    topic_update: scrubClip(parsed.topic_update ?? '', 300).trim(),
    decisions: normalizeItems(parsed.decisions, 3),
    facts: normalizeItems(parsed.facts, 3),
    confidence: Number.isFinite(confidence) ? confidence : 0,
  };
}

function mergeEv(oldEv, addEv) {
  const ids = new Set();
  for (const s of [String(oldEv ?? ''), String(addEv ?? '')]) {
    for (const m of s.matchAll(/#(\d+)/g)) ids.add(Number(m[1]));
  }
  if (ids.size > 0) return [...ids].sort((a, b) => a - b).map(n => `#${n}`).join(',');
  return [oldEv, addEv].filter(Boolean).join(',');
}

function evString({ userIndices = [], assistantIndex = null }) {
  const ids = [];
  for (const i of userIndices) if (Number.isFinite(Number(i))) ids.push(Number(i));
  if (Number.isFinite(Number(assistantIndex)) && assistantIndex !== null) ids.push(Number(assistantIndex));
  return [...new Set(ids)].sort((a, b) => a - b).map(n => `#${n}`).join(',');
}

function pushHistory(node) {
  if (!Array.isArray(node.history)) node.history = [];
  node.history.push({ summary: node.summary ?? '', time: node.time ?? '', ev: node.ev ?? '' });
  if (node.history.length > 20) node.history = node.history.slice(-20);
}

function appendDetail(node, addition) {
  const add = String(addition ?? '').trim();
  if (!add) return false;
  if (String(node.detail ?? '').includes(add)) return false;
  node.detail = clip(node.detail ? `${node.detail}；${add}` : add, 2000);
  return true;
}

/**
 * Merge a parsed judge result into the graph.
 * @returns {{skipped: boolean, reason?: string, topic_id?: string, added: string[], updated: string[]}}
 */
export function applyJudgeResult(store, scope, result, { userIndices = [], assistantIndex = null, tm = '', now = Date.now() } = {}) {
  if (!result || result.topic_id === '__skip__') return { skipped: true, reason: 'skip', added: [], updated: [] };
  const graph = store.loadGraph(scope);
  const nodes = graph.nodes.map(n => ({ ...n, history: Array.isArray(n.history) ? [...n.history] : [] }));
  const edges = graph.edges.map(e => ({ ...e }));
  const byId = new Map(nodes.map(n => [n.id, n]));
  const topicByLabel = new Map();
  const nodeIndex = new Map();
  for (const n of nodes) {
    nodeIndex.set(`${n.type}\u0000${normLabel(n.label)}`, n);
    if (n.type === 'topic') topicByLabel.set(normLabel(n.label), n);
  }
  const evidence = evString({ userIndices, assistantIndex });
  const changed = new Map();
  const newEdges = [];
  const edgeKeys = new Set(edges.map(e => `${e.s}|${e.t}|${e.rel}`));
  const added = [];
  const updated = [];
  const counters = {
    T: maxNumericId(nodes, 'T'),
    E: maxNumericId(nodes, 'E'),
    F: maxNumericId(nodes, 'F'),
    D: maxNumericId(nodes, 'D'),
  };
  const nextId = (type) => {
    const prefix = TYPE_PREFIX[type];
    counters[prefix] = (counters[prefix] ?? 0) + 1;
    return `${prefix}${counters[prefix]}`;
  };

  let topic = null;
  const tid = String(result.topic_id ?? '').trim();
  if (tid === '__new__') {
    const label = result.new_label || '';
    if (!label) return { skipped: true, reason: 'new topic without a label', added: [], updated: [] };
    topic = topicByLabel.get(normLabel(label)) ?? null;
    if (!topic) {
      topic = { id: nextId('topic'), type: 'topic', label, summary: result.topic_summary || label, detail: result.topic_update || '', time: tm, ev: evidence, history: [] };
      nodes.push(topic);
      byId.set(topic.id, topic);
      topicByLabel.set(normLabel(label), topic);
      nodeIndex.set(`topic\u0000${normLabel(label)}`, topic);
      changed.set(topic.id, topic);
      added.push(`topic:${topic.id}:${label}`);
    }
  } else {
    const candidate = byId.get(tid);
    if (candidate?.type === 'topic') topic = candidate;
    if (!topic && result.new_label) {
      topic = topicByLabel.get(normLabel(result.new_label)) ?? null;
      if (!topic) {
        topic = { id: nextId('topic'), type: 'topic', label: result.new_label, summary: result.topic_summary || result.new_label, detail: result.topic_update || '', time: tm, ev: evidence, history: [] };
        nodes.push(topic);
        byId.set(topic.id, topic);
        topicByLabel.set(normLabel(result.new_label), topic);
        nodeIndex.set(`topic\u0000${normLabel(result.new_label)}`, topic);
        changed.set(topic.id, topic);
        added.push(`topic:${topic.id}:${result.new_label}`);
      }
    }
  }
  if (!topic) return { skipped: true, reason: 'invalid topic id', added: [], updated: [] };

  if (result.topic_summary && result.topic_summary !== topic.summary) {
    if (topic.summary) pushHistory(topic);
    topic.summary = clip(result.topic_summary, 200);
    changed.set(topic.id, topic);
    if (!added.some(x => x.startsWith(`topic:${topic.id}:`))) updated.push(`topic:${topic.id}`);
  }
  if (result.topic_update && appendDetail(topic, result.topic_update)) {
    changed.set(topic.id, topic);
  }
  const mergedTopicEv = mergeEv(topic.ev, evidence);
  if (mergedTopicEv !== topic.ev) {
    topic.ev = mergedTopicEv;
    changed.set(topic.id, topic);
  }

  const addChild = (type, items) => {
    for (const item of items) {
      const label = String(item.label ?? '').trim();
      if (!label) continue;
      const key = `${type}\u0000${normLabel(label)}`;
      let node = nodeIndex.get(key);
      if (node) {
        let touched = false;
        const detail = String(item.detail ?? '').trim();
        if (detail) {
          if (appendDetail(node, detail)) touched = true;
          if (detail !== node.summary) {
            pushHistory(node);
            node.summary = clip(detail, 200);
            touched = true;
          }
          node.time = tm || node.time;
        }
        const ev = mergeEv(node.ev, evidence);
        if (ev !== node.ev) { node.ev = ev; touched = true; }
        if (touched) {
          changed.set(node.id, node);
          updated.push(`${type}:${node.id}`);
        }
      } else {
        node = {
          id: nextId(type),
          type,
          label,
          summary: clip(item.detail || label, 200),
          detail: clip(item.detail || '', 300),
          time: tm,
          ev: evidence,
          history: [],
        };
        nodes.push(node);
        nodeIndex.set(key, node);
        changed.set(node.id, node);
        added.push(`${type}:${node.id}:${label}`);
        const edgeKey = `${node.id}|${topic.id}|属于`;
        if (!edgeKeys.has(edgeKey)) {
          edgeKeys.add(edgeKey);
          newEdges.push({ s: node.id, t: topic.id, rel: '属于', ev: evidence });
        }
      }
    }
  };
  addChild('decision', result.decisions ?? []);
  addChild('fact', result.facts ?? []);

  if (changed.size > 0 || newEdges.length > 0) {
    store.applyGraphDelta(scope, { nodes: [...changed.values()], edges: newEdges });
  }
  return { skipped: false, topic_id: topic.id, added, updated, now };
}
