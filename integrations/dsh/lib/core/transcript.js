/**
 * Turn the Harness session log (or a derived message list) into the compact
 * transcript the graph builder understands. Only real user messages and the
 * final assistant reply of each completed turn are kept; injected context and
 * tool/system messages are skipped.
 */
import { clip, eventTm, textOfContent } from './util.js';

function messageText(content) {
  return clip(textOfContent(content).trim(), 4000);
}

/**
 * Build a transcript from `sessionQuery.readSession(id).events`.
 * @returns {{messages: Array<object>, title: string, lastTurn: number}}
 */
export function transcriptFromSessionEvents(events) {
  const turns = new Map();
  let currentTurn = null;
  let title = '';
  let sawTurn = false;
  const ensureTurn = (turn) => {
    const key = Number.isFinite(Number(turn)) ? Number(turn) : 0;
    if (!turns.has(key)) turns.set(key, { users: [], assistant: null, ended: false, reason: null });
    return turns.get(key);
  };

  for (const event of events ?? []) {
    if (!event || typeof event !== 'object') continue;
    switch (event.type) {
      case 'turn/start':
        sawTurn = true;
        currentTurn = Number(event.data?.turn ?? 0);
        ensureTurn(currentTurn);
        break;
      case 'user/message': {
        if (event.data?.source?.kind !== 'user') break;
        const text = messageText(event.data?.content);
        if (!text) break;
        const turn = currentTurn ?? 0;
        const st = ensureTurn(turn);
        st.users.push({
          role: 'human',
          text,
          tm: eventTm(event.time),
          src_id: event.data?.id ?? null,
          turn: Number.isFinite(Number(turn)) ? Number(turn) : null,
          created_at: event.time ?? null,
          _seq: event.seq ?? 0,
        });
        break;
      }
      case 'assistant/message': {
        const text = messageText(event.data?.message?.content);
        if (!text) break;
        const turn = Number.isFinite(Number(event.data?.turn)) ? Number(event.data.turn) : (currentTurn ?? 0);
        const st = ensureTurn(turn);
        st.assistant = {
          role: 'ai',
          text,
          tm: eventTm(event.time),
          src_id: event.data?.message?.id ?? null,
          turn: Number.isFinite(Number(turn)) ? Number(turn) : null,
          created_at: event.time ?? null,
          _seq: event.seq ?? 0,
        };
        break;
      }
      case 'turn/end': {
        const turn = Number(event.data?.turn ?? currentTurn ?? 0);
        const st = ensureTurn(turn);
        st.ended = true;
        st.reason = event.data?.reason?.kind ?? null;
        break;
      }
      case 'session/title': {
        const t = String(event.data?.title ?? '').trim();
        if (t) title = t;
        break;
      }
      default:
        break;
    }
  }

  const selected = [];
  for (const [turn, st] of [...turns.entries()].sort((a, b) => a[0] - b[0])) {
    if (!st.assistant) continue;
    if (st.reason && st.reason !== 'completed' && st.reason !== 'max-tokens') continue;
    // A log without turn boundaries still has an assistant message; keep it
    // when it is the only evidence of that turn.
    if (sawTurn && st.ended === false) continue;
    const items = [...st.users, st.assistant].sort((a, b) => (a._seq ?? 0) - (b._seq ?? 0));
    for (const item of items) {
      const { _seq, ...rest } = item;
      selected.push(rest);
    }
  }

  // Very old/partial logs may have no turn/end framing at all. Fall back to
  // event order so a backfill can still build something useful.
  if (selected.length === 0) {
    for (const event of events ?? []) {
      if (event?.type === 'user/message' && event.data?.source?.kind === 'user') {
        const text = messageText(event.data?.content);
        if (text) selected.push({ role: 'human', text, tm: eventTm(event.time), src_id: event.data?.id ?? null, turn: null, created_at: event.time ?? null });
      } else if (event?.type === 'assistant/message') {
        const text = messageText(event.data?.message?.content);
        if (text) selected.push({ role: 'ai', text, tm: eventTm(event.time), src_id: event.data?.message?.id ?? null, turn: null, created_at: event.time ?? null });
      }
    }
  }

  const lastTurn = selected.reduce((max, m) => Math.max(max, Number(m.turn) || 0), 0);
  return { messages: selected, title, lastTurn };
}

/**
 * Fallback for profiles without sessionQuery: deriveMessages() from the live
 * Session. Timestamps are unavailable there, so the current time is used.
 */
export function transcriptFromDerived(messages, now = Date.now()) {
  const out = [];
  for (const message of messages ?? []) {
    if (!message || typeof message !== 'object') continue;
    if (message.role === 'user') {
      if (message.source?.kind !== 'user') continue;
      const text = messageText(message.content);
      if (!text) continue;
      out.push({ role: 'human', text, tm: eventTm(now), src_id: message.id ?? null, turn: null, created_at: now });
    } else if (message.role === 'assistant') {
      const text = messageText(message.content);
      if (!text) continue;
      out.push({ role: 'ai', text, tm: eventTm(now), src_id: message.id ?? null, turn: null, created_at: now });
    }
  }
  return { messages: out, title: '', lastTurn: 0 };
}
