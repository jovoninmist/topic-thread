/**
 * LLM extraction: transcript chunks -> topic/event/fact/decision nodes + edges.
 * The complete callback is supplied by the host (local Qwen or DSH LLM) so this
 * module stays free of network and provider code.
 */
import { clip, normLabel, normalizeTime, parseJson, scrubClip } from './util.js';

export const CHUNK = 40;

export const PROMPT = `你是对话知识抽取器。下面是一段很长的多话题对话（编号 + 时间 + 说话人）。
请把它整理成「话题线」节点网。只输出 JSON（不要解释），结构：
{
 "nodes": [
   {"type":"topic|event|fact|decision",
    "label":"短名(<=20字，唯一)",
    "summary":"一句话(<=60字)",
    "detail":"关键数字/原文证据(<=120字，没有可空)",
    "time":"MM-DD 或 MM-DD HH:MM",
    "ev":"#{消息序号}"}
 ],
 "edges": [
   {"from":"节点label 或 话题label", "to":"节点label", "rel":"属于|因果|导致|支撑|相关"}
 ]
}
规则：
1) topic = 反复讨论的主题（如"发布计划""客户反馈"）；event=发生过的事；fact=确定的数字/事实；decision=做过的决定。
2) 每个 event/fact/decision 用 "属于" 连到一个 topic。
3) 最多 12 个 topic、25 个 event/fact/decision；跨话题只保留真正有关联的边（rel 用 因果/支撑/相关）。
4) detail 里绝不能放密码/token/密钥；不确定的时间可空；ev 用消息序号。
5) 只根据材料，不要编。`;

const PREFIX = { topic: 'T', event: 'E', fact: 'F', decision: 'D' };

export function chunkMessages(msgs, size = CHUNK) {
  const out = [];
  for (let i = 0; i < msgs.length; i += size) out.push(msgs.slice(i, i + size));
  return out;
}

function fmtMessage(k, m) {
  const who = m.role === 'human' ? '用户' : '助手';
  return `#${k} [${m.tm ?? ''}] ${who}: ${String(m.text ?? '').slice(0, 900)}`;
}

export function renderChunk(chunk, startIdx) {
  return chunk.map((m, i) => fmtMessage(startIdx + i, m)).join('\n');
}

function safe(value, limit) {
  return scrubClip(value, limit);
}

/**
 * Build a graph from messages.
 * @param {Array<object>} msgs {role:'human'|'ai', text, tm, ev?}
 * @param {(prompt: string, opts: {maxTokens: number}) => Promise<string>} complete
 * @param {{chunkSize?: number, onProgress?: (p: object) => Promise<void>|void}} options
 */
export async function buildGraph(msgs, complete, { chunkSize = CHUNK, onProgress = null } = {}) {
  const chunks = chunkMessages(msgs, chunkSize);
  const nodes = new Map(); // key = type + '\u0000' + normLabel
  const labelIdx = new Map(); // normLabel -> [[type, normLabel]]
  const edges = [];
  const seenEdges = new Set();
  const counters = {};
  let failedChunks = 0;
  let lastError = '';

  for (let ci = 0; ci < chunks.length; ci++) {
    const chunk = chunks[ci];
    const start = ci * chunkSize;
    const prompt = `${PROMPT}\n\n【对话片段】\n${renderChunk(chunk, start + 1)}`;
    let out = null;
    let badChunk = false;
    try {
      out = parseJson(await complete(prompt, { maxTokens: 3500 }));
      if (!out || typeof out !== 'object' || Array.isArray(out)) badChunk = true;
    } catch (error) {
      badChunk = true;
      lastError = String(error?.message ?? error).slice(0, 200);
      out = null;
    }
    if (badChunk) {
      failedChunks++;
      if (onProgress) await onProgress({ chunk: ci + 1, chunks: chunks.length, failedChunks, nodes: nodes.size, edges: edges.length });
      continue;
    }

    for (const n of Array.isArray(out.nodes) ? out.nodes : []) {
      if (!n || typeof n !== 'object') continue;
      const type = String(n.type ?? '').toLowerCase().trim();
      if (!(type in PREFIX)) continue;
      const label = safe(n.label ?? '', 30).trim();
      if (!label) continue;
      const norm = normLabel(label);
      const key = `${type}\u0000${norm}`;
      if (nodes.has(key)) {
        const cur = nodes.get(key);
        const newSummary = safe(n.summary ?? '', 200);
        const newDetail = safe(n.detail ?? '', 200);
        const newTime = normalizeTime(safe(n.time ?? '', 16));
        const newEv = safe(n.ev ?? '', 100);
        if (newSummary && newSummary !== cur.summary) {
          cur.history.push({ summary: cur.summary, time: cur.time, ev: cur.ev });
          cur.summary = newSummary;
        }
        if (newTime && newTime !== cur.time) cur.time = newTime;
        if (newEv) cur.ev = newEv;
        if (newDetail && !cur.detail.includes(newDetail)) {
          cur.detail = cur.detail ? clip(`${cur.detail}；${newDetail}`, 400) : newDetail;
        }
        continue;
      }
      counters[type] = (counters[type] ?? 0) + 1;
      nodes.set(key, {
        id: `${PREFIX[type]}${counters[type]}`,
        type,
        label,
        summary: safe(n.summary ?? '', 200),
        detail: safe(n.detail ?? '', 200),
        time: normalizeTime(safe(n.time ?? '', 16)),
        ev: safe(n.ev ?? '', 100),
        history: [],
      });
      if (!labelIdx.has(norm)) labelIdx.set(norm, []);
      labelIdx.get(norm).push([type, norm]);
    }

    const resolve = (label) => {
      const cands = labelIdx.get(normLabel(label));
      if (!cands) return null;
      const topic = cands.find(([type]) => type === 'topic');
      const chosen = topic ?? cands[0];
      return nodes.get(`${chosen[0]}\u0000${chosen[1]}`)?.id ?? null;
    };

    for (const e of Array.isArray(out.edges) ? out.edges : []) {
      if (!e || typeof e !== 'object') continue;
      const a = resolve(e.from ?? '');
      const b = resolve(e.to ?? '');
      if (!a || !b || a === b) continue;
      const rel = safe(e.rel ?? '属于', 20) || '属于';
      const key = `${a}|${b}|${rel}`;
      if (seenEdges.has(key)) continue;
      seenEdges.add(key);
      edges.push({ s: a, t: b, rel, ev: safe(e.ev ?? '', 100) });
    }

    if (onProgress) await onProgress({ chunk: ci + 1, chunks: chunks.length, failedChunks, nodes: nodes.size, edges: edges.length });
  }

  return { nodes: [...nodes.values()], edges, chunks: chunks.length, failedChunks, lastError };
}
