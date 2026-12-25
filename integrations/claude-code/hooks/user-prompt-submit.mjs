#!/usr/bin/env node
/**
 * Claude Code UserPromptSubmit hook.
 *
 * Input (stdin JSON): { session_id, prompt, ... }. Scope is claude:<session_id>
 * unless TOPIC_THREAD_SCOPE overrides it. The hook only reads the graph and
 * prints a topic card to stdout; Claude Code adds that text to the context.
 */
import { existsSync } from 'node:fs';
import { Store } from '@topic-thread/core/store.js';
import { Settings } from '@topic-thread/core/settings.js';
import { buildContextForStore } from '@topic-thread/core/route.js';
import { defaultDbPath } from '@topic-thread/core/paths.js';

async function readStdin() {
  let input = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) input += chunk;
  return input;
}

try {
  const raw = await readStdin();
  const data = raw.trim() ? JSON.parse(raw) : {};
  const prompt = String(data.prompt ?? '').trim();
  const sessionId = String(data.session_id ?? '').trim();
  const dbPath = process.env.TOPIC_THREAD_DB_PATH || defaultDbPath();
  if (!prompt || !sessionId || !existsSync(dbPath)) {
    process.exit(0);
  }
  const scope = process.env.TOPIC_THREAD_SCOPE || `claude:${sessionId}`;
  const store = new Store(dbPath);
  try {
    const settings = new Settings(store).get();
    const routed = buildContextForStore(store, scope, prompt, {
      k: settings.maxCards,
      budget: settings.maxInjectChars,
      supplement: 3,
      fallbackToMessages: settings.fallbackToMessages,
    });
    if (routed.context) process.stdout.write(routed.context + '\n');
  } finally {
    store.close();
  }
} catch (error) {
  // A hook must not block the user's prompt on a memory error.
  process.stderr.write(`topic-thread hook: ${String(error?.message ?? error)}\n`);
  process.exit(0);
}
