#!/usr/bin/env node
/**
 * Claude Code Stop hook.
 *
 * Reads the transcript JSONL referenced by the hook input, extracts the last
 * real user message and the final assistant text, then stores/judges that turn
 * through the shared core. This requires an explicit OpenAI-compatible judge
 * endpoint (TOPIC_THREAD_JUDGE_BASE_URL / TOPIC_THREAD_JUDGE_MODEL); it does
 * not silently use DSH's environment model or a localhost default.
 * The hook never blocks the Claude turn and prints nothing to stdout.
 */
import { existsSync, readFileSync } from 'node:fs';
import { Store } from '@topic-thread/core/store.js';
import { CARD_HEADER } from '@topic-thread/protocol';
import { ingestTurn } from '@topic-thread/core/ingest.js';
import { judgeProviderFromEnv } from '@topic-thread/core/judge-provider.js';
import { defaultDbPath } from '@topic-thread/core/paths.js';

async function readStdin() {
  let input = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) input += chunk;
  return input;
}

function textOf(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .filter(block => block && block.type === 'text' && typeof block.text === 'string')
    .map(block => block.text)
    .join('');
}

function isRealUser(entry) {
  if (!entry || entry.type !== 'user' || entry.isMeta === true || entry.isSidechain === true) return false;
  if (entry.message?.role !== 'user') return false;
  return true;
}

/** Return the last real user turn + final assistant text, or null. */
export function lastTurnFromTranscript(text) {
  const entries = [];
  for (const line of String(text).split('\n')) {
    if (!line.trim()) continue;
    try { entries.push(JSON.parse(line)); } catch { /* skip malformed line */ }
  }

  const users = [];
  for (let i = 0; i < entries.length; i++) {
    if (!isRealUser(entries[i])) continue;
    let body = textOf(entries[i].message?.content).trim();
    // An injected topic card is written as a user message by the prompt hook;
    // it must never become a "real" user turn for the judge.
    if (body.includes(CARD_HEADER)) continue;
    if (!body) continue;
    users.push({ index: i, text: body });
  }
  if (users.length === 0) return null;
  const lastUser = users[users.length - 1];
  let assistantText = '';
  for (let i = lastUser.index + 1; i < entries.length; i++) {
    const e = entries[i];
    if (!e || e.type !== 'assistant' || e.isSidechain === true) continue;
    if (e.message?.role !== 'assistant') continue;
    const t = textOf(e.message?.content).trim();
    if (t) assistantText = t;
  }
  if (!assistantText) return null;
  return { turn: users.length, userText: lastUser.text, assistantText };
}

try {
  const raw = await readStdin();
  const data = raw.trim() ? JSON.parse(raw) : {};
  const sessionId = String(data.session_id ?? '').trim();
  const transcriptPath = String(data.transcript_path ?? '').trim();
  if (data.stop_hook_active === true || !sessionId || !transcriptPath || !existsSync(transcriptPath)) {
    process.exit(0);
  }
  const turnData = lastTurnFromTranscript(readFileSync(transcriptPath, 'utf8'));
  if (!turnData) process.exit(0);

  const dbPath = process.env.TOPIC_THREAD_DB_PATH || defaultDbPath();
  const scope = process.env.TOPIC_THREAD_SCOPE || `claude:${sessionId}`;
  const store = new Store(dbPath);
  try {
    const provider = judgeProviderFromEnv(store);
    const result = await ingestTurn(store, {
      scope,
      sessionId: scope,
      turn: turnData.turn,
      users: [{ text: turnData.userText }],
      assistant: { text: turnData.assistantText },
      complete: provider.complete,
      model: provider.model,
    });
    process.stderr.write(`topic-thread stop hook: ${JSON.stringify({ scope, turn: turnData.turn, skipped: result.skipped ?? false })}\n`);
  } finally {
    store.close();
  }
} catch (error) {
  process.stderr.write(`topic-thread stop hook: ${String(error?.message ?? error)}\n`);
  process.exit(0);
}
