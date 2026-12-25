/**
 * Shared helpers for the topic-threads plugin: time/date handling, text
 * extraction, secret scrubbing, and robust JSON parsing.
 */
import { homedir } from 'node:os';
import { join } from 'node:path';

export const PRE_HEADER = '【历史话题卡｜自动检索，可能不相关，可忽略】';
export const PRE_FOOTER = '【/历史话题卡】';

export const TYPE_CN = { event: '事件', fact: '事实', decision: '决定', topic: '话题' };

export const TYPE_PREFIX = { topic: 'T', event: 'E', fact: 'F', decision: 'D' };

export function nowTm(ms = Date.now()) {
  const n = Number(ms);
  const d = new Date(Number.isFinite(n) && n > 0 ? n : Date.now());
  return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** True for labels that are only a conversational stub, not a useful scope name. */
export function isGenericLabelText(text) {
  const t = String(text ?? '').trim();
  if (t === '') return true;
  if (/^继续/.test(t)) return true;
  return /^(继续|接着|然后|下一步|再说|详细|展开|说说|集成|好的|ok|go on|continue|next|more)$/i.test(t);
}

/** True for short conversational continuations that need the previous turn as context. */
export function isFollowUpText(text) {
  const t = String(text ?? '').trim();
  if (t.length === 0) return false;
  if (t.length <= 4) return true;
  return /^(继续|接着|然后|下一步|再说|详细|展开|说说|go on|continue|next|more|and then)/i.test(t);
}

export function dshHome() {
  return process.env.DSH_HOME || join(homedir(), '.dsh-desktop');
}

export function expandHome(p) {
  const s = String(p ?? '').trim();
  if (s === '~') return homedir();
  if (s.startsWith('~/') || s.startsWith('~\\')) return join(homedir(), s.slice(2));
  return s;
}

export function clip(value, max) {
  const s = String(value ?? '');
  return s.length > max ? s.slice(0, max) : s;
}

/** Normalized identity for a node label; keeps type-specific labels distinct. */
export function normLabel(value) {
  return String(value ?? '').toLowerCase().replace(/\s+/g, '');
}

export function typeCn(type) {
  return TYPE_CN[type] ?? type ?? '';
}

/**
 * Extract plain text from a DSH/OpenAI/Anthropic-shaped content value.
 * Reasoning, tool-use and image blocks are ignored.
 */
export function textOfContent(content) {
  if (content === null || content === undefined) return '';
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    const parts = [];
    for (const block of content) {
      if (typeof block === 'string') {
        parts.push(block);
        continue;
      }
      if (!block || typeof block !== 'object') continue;
      if (['thinking', 'reasoning', 'tool_use', 'tool-result', 'tool_result', 'image', 'image_url'].includes(block.type)) continue;
      const text = block.text ?? block.content;
      if (typeof text === 'string' && text !== '') parts.push(text);
    }
    return parts.join('\n');
  }
  if (typeof content === 'object') {
    if (typeof content.text === 'string') return content.text;
    if (typeof content.content === 'string') return content.content;
  }
  return '';
}

const SECRET_RE = /(sk-[a-zA-Z0-9]{10,}|Bearer\s+\S+|(?:token|secret|password|passwd|api[_-]?key)\s*[=:]\s*\S+|1[3-9]\d{9})/gi;

/** Best-effort secret scrubbing for extracted graph text. */
export function scrub(value) {
  return String(value ?? '').replace(SECRET_RE, '[脱敏]');
}

export function scrubClip(value, max) {
  return clip(scrub(value), max);
}

/** Convert "12月16日", "2026-12-16 09:30" etc. to the canonical MM-DD[ HH:MM]. */
export function normalizeTime(value) {
  const s = String(value ?? '').trim();
  if (s === '') return '';
  let m = s.match(/(?:20\d{2})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})(?:\s*日)?(?:\s*(\d{1,2}):(\d{2}))?/);
  if (!m) m = s.match(/(\d{1,2})\s*[-/.月]\s*(\d{1,2})(?:\s*日)?(?:\s*(\d{1,2}):(\d{2}))?/);
  if (!m) return clip(s, 16);
  const mm = Number(m[1]);
  const dd = Number(m[2]);
  if (!(mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31)) return clip(s, 16);
  const date = `${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
  if (m[3] !== undefined && m[4] !== undefined) {
    const hh = Number(m[3]);
    const mi = Number(m[4]);
    if (hh >= 0 && hh <= 23 && mi >= 0 && mi <= 59) {
      return `${date} ${String(hh).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
    }
  }
  return date;
}

const DATE_WORDS = /(日期|哪天|哪一天|当天|那天|时候|什么时候|发生|事件|时间|几号|几月|几点|日)/;

/** Detect a date in a question, avoiding bare numeric ranges such as "3-5 files". */
export function detectDate(question) {
  const q = String(question ?? '');
  const valid = (mm, dd) => {
    const a = Number(mm), b = Number(dd);
    return a >= 1 && a <= 12 && b >= 1 && b <= 31 ? `${String(a).padStart(2, '0')}-${String(b).padStart(2, '0')}` : null;
  };
  let m = q.match(/(?:20\d{2})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})/);
  if (m) return valid(m[1], m[2]);
  m = q.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
  if (m) return valid(m[1], m[2]);
  m = q.match(/(\d{1,2})\s*[-/]\s*(\d{1,2})/);
  if (!m) return null;
  const d = valid(m[1], m[2]);
  if (!d) return null;
  const trimmed = q.trim();
  if (DATE_WORDS.test(q) || trimmed === m[0] || trimmed === `${m[0]}?` || trimmed === `${m[0]}？`) return d;
  return null;
}

/**
 * Parse a JSON object from noisy model output.
 * Prefers the whole string, then the first balanced {...} block.
 */
export function parseJson(text) {
  if (typeof text !== 'string') return null;
  let s = text.trim();
  if (s === '') return null;
  s = s.replace(/^```[a-zA-Z0-9_-]*\s*/, '').replace(/\s*```$/, '');
  try { return JSON.parse(s); } catch { /* scan below */ }
  for (let start = 0; start < s.length; start++) {
    if (s[start] !== '{') continue;
    let depth = 0;
    let inStr = false;
    let esc = false;
    for (let i = start; i < s.length; i++) {
      const ch = s[i];
      if (inStr) {
        if (esc) { esc = false; continue; }
        if (ch === '\\') { esc = true; continue; }
        if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') { inStr = true; continue; }
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          try { return JSON.parse(s.slice(start, i + 1)); } catch { break; }
        }
      }
    }
  }
  return null;
}

export function isSubagentSession(session) {
  return Number(session?.header?.delegationDepth ?? 0) > 0;
}

export function maxNumericId(nodes, prefix) {
  let max = 0;
  for (const n of nodes) {
    if (typeof n.id !== 'string' || !n.id.startsWith(prefix)) continue;
    const rest = n.id.slice(prefix.length);
    if (/^\d+$/.test(rest)) max = Math.max(max, Number(rest));
  }
  return max;
}

/** Format a DSH event timestamp (epoch ms) as MM-DD HH:MM; missing/null -> now. */
export function eventTm(ms) {
  const n = ms === null || ms === undefined || ms === '' ? NaN : Number(ms);
  return nowTm(Number.isFinite(n) && n > 0 ? n : Date.now());
}

export function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
