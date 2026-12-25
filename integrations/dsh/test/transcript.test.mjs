import test from 'node:test';
import assert from 'node:assert/strict';
import { transcriptFromDerived, transcriptFromSessionEvents } from '@topic-thread/core/transcript.js';

function user(seq, time, text, id, kind = 'user') {
  return { type: 'user/message', seq, time, data: { content: [{ type: 'text', text }], source: { kind }, id } };
}
function assistant(seq, time, text, id, turn, step = 1) {
  return { type: 'assistant/message', seq, time, data: { turn, step, message: { content: [{ type: 'text', text }], id } } };
}

test('transcript: completed turns, final assistant, skip injected/aborted', () => {
  const events = [
    { type: 'turn/start', seq: 1, time: 1000, data: { turn: 1 } },
    user(2, 1001, '第一问', 'u1'),
    user(3, 1002, '历史话题卡', 'ctx1', 'plugin:dsh-topic-threads'),
    assistant(4, 1003, '中间工具步骤', 'a0', 1),
    assistant(5, 1004, '最终回答', 'a1', 1, 2),
    { type: 'turn/end', seq: 6, time: 1005, data: { turn: 1, reason: { kind: 'completed' } } },
    { type: 'session/title', seq: 7, time: 1006, data: { title: '测试会话' } },
    { type: 'turn/start', seq: 8, time: 2000, data: { turn: 2 } },
    user(9, 2001, '第二问', 'u2'),
    assistant(10, 2002, '被中断的回答', 'a2', 2),
    { type: 'turn/end', seq: 11, time: 2003, data: { turn: 2, reason: { kind: 'aborted' } } },
  ];
  const out = transcriptFromSessionEvents(events);
  assert.deepEqual(out.messages.map(m => [m.role, m.text]), [['human', '第一问'], ['ai', '最终回答']]);
  assert.equal(out.title, '测试会话');
  assert.equal(out.lastTurn, 1);
  assert.equal(out.messages[0].src_id, 'u1');
  assert.equal(out.messages[1].src_id, 'a1');
});

test('transcript: no turn framing falls back to event order', () => {
  const out = transcriptFromSessionEvents([
    user(1, 1000, '问', 'u1'),
    assistant(2, 1001, '答', 'a1', 0),
  ]);
  assert.deepEqual(out.messages.map(m => m.text), ['问', '答']);
});

test('transcript: deriveMessages fallback skips injected context', () => {
  const out = transcriptFromDerived([
    { id: 'u1', role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '真实提问' }] },
    { id: 'ctx', role: 'user', source: { kind: 'plugin:dsh-topic-threads' }, content: [{ type: 'text', text: '注入卡片' }] },
    { id: 'a1', role: 'assistant', source: { kind: 'model' }, content: [{ type: 'text', text: '真实回答' }] },
  ]);
  assert.deepEqual(out.messages.map(m => [m.role, m.text]), [['human', '真实提问'], ['ai', '真实回答']]);
  assert.equal(out.messages[0].src_id, 'u1');
  assert.equal(out.messages[1].src_id, 'a1');
});
