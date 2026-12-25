import { applyJudgeResult, buildJudgePrompt, parseJudgeResult } from './judge.js';
import { clip, eventTm, isGenericLabelText } from './util.js';

/**
 * Ingest one completed user/assistant turn and judge it.
 *
 * `complete(prompt)` is the host/judge bridge: it returns the judge model's
 * text. This module owns no model/endpoint. If the judge fails, the messages
 * remain in the scope (for evidence) and the graph is unchanged.
 */
export async function ingestTurn(store, {
  scope,
  sessionId = scope,
  turn,
  users,
  assistant,
  complete,
  model = 'generic',
  now = Date.now(),
} = {}) {
  if (!scope) throw new Error('scope is required');
  if (!Number.isInteger(turn) || turn < 0) throw new Error('turn must be a non-negative integer');
  if (typeof complete !== 'function') throw new Error('complete judge function is required');
  if (!assistant || typeof assistant.text !== 'string') throw new Error('assistant text is required');

  const userList = Array.isArray(users) && users.length ? users : [{ text: '' }];
  if (!store.claimTurn(sessionId, turn)) {
    return { skipped: true, reason: 'turn already claimed', scope, sessionId, turn };
  }

  try {
    const msgs = userList.map(u => ({
      role: 'human',
      text: clip(u.text ?? '', 4000),
      tm: eventTm(u.time ?? now),
      src_id: u.id ?? null,
      turn,
      created_at: u.time ?? now,
    })).concat([{
      role: 'ai',
      text: clip(assistant.text, 4000),
      tm: eventTm(assistant.time ?? now),
      src_id: assistant.id ?? null,
      turn,
      created_at: assistant.time ?? now,
    }]);

    const idxs = store.appendMessages(scope, msgs);
    const userIndices = idxs.slice(0, userList.length);
    const assistantIndex = idxs[idxs.length - 1];
    const topics = store.loadGraph(scope).nodes.filter(n => n.type === 'topic');
    const prompt = buildJudgePrompt({
      userText: userList.map(u => u.text ?? '').join('\n\n'),
      assistantText: assistant.text,
      topics,
    });
    const text = await complete(prompt);
    const result = parseJudgeResult(text);
    if (!result) throw new Error('judge returned no valid JSON object');

    const applied = applyJudgeResult(store, scope, result, {
      userIndices,
      assistantIndex,
      tm: eventTm(assistant.time ?? now),
      now,
    });

    if (!applied.skipped) {
      const current = store.getMeta(`label:${scope}`) ?? '';
      const firstUser = clip(userList.map(u => u.text ?? '').join(' '), 80);
      if (!current || current === firstUser || isGenericLabelText(current)) {
        const graph = store.loadGraph(scope);
        const topic = graph.nodes.find(n => n.id === applied.topic_id) ?? graph.nodes.find(n => n.type === 'topic');
        if (topic?.label) store.setMeta(`label:${scope}`, clip(topic.label, 120));
      }
    }

    store.finishTurn(sessionId, turn, 'done', applied.skipped ? `skipped: ${applied.reason ?? 'skip'}` : null, model);
    return { skipped: false, scope, sessionId, turn, messages: idxs, ...applied };
  } catch (error) {
    try { store.finishTurn(sessionId, turn, 'failed', String(error?.message ?? error).slice(0, 500), model); } catch { /* ignore */ }
    throw error;
  }
}
