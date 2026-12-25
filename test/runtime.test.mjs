import test from 'node:test';
import assert from 'node:assert/strict';
import { createRuntime } from '../lib/host/runtime.js';
import { tempDb, waitFor } from './helpers.mjs';

test('runtime: short follow-up uses the previous turn to retrieve topic cards', async () => {
  const tmp = tempDb();
  const previous = process.env.TOPIC_THREADS_DB_PATH;
  process.env.TOPIC_THREADS_DB_PATH = tmp.file;
  const handlers = new Map();
  const ctx = {
    logger: { warn() {}, error() {}, info() {} },
    inject(_names, callback) { callback({ effect(fn) { return fn(); }, get() { return undefined; } }); },
    effect(fn) { return fn(); },
    on(name, handler) { if (!handlers.has(name)) handlers.set(name, []); handlers.get(name).push(handler); },
  };
  let runtime = null;
  try {
    runtime = createRuntime(ctx, { settings: { autoInject: true } });
    runtime.store.importGraph('dsh:s-follow', {
      nodes: [{ id: 'T1', type: 'topic', label: '外网接入', summary: '路由器端口映射与 DDNS', time: '12-23' }],
      edges: [],
    });
    runtime.store.saveMessages('dsh:s-follow', [
      { role: 'human', text: '路由器端口映射能打通吗', tm: '12-23 10:00' },
      { role: 'ai', text: '可以，外网 18080 到内网 8080', tm: '12-23 10:01' },
    ]);
    const session = { id: 's-follow', header: { delegationDepth: 0 }, deriveMessages: () => [] };
    const agent = { session };
    const human = { id: 'u-follow', role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '继续' }] };
    const pre = handlers.get('agent/pre-step')[0];
    const decision = await pre(
      { agent, messages: [human], turn: 1, step: 1, signal: new AbortController().signal, modelSelection: {} },
      async () => ({ kind: 'enter', messages: [] }),
    );
    assert.equal(decision.kind, 'enter');
    assert.equal(decision.messages.length, 1);
    assert.match(decision.messages[0].content[0].text, /外网接入/);
  } finally {
    try { runtime?.store.close(); } catch { /* ignore */ }
    if (previous === undefined) delete process.env.TOPIC_THREADS_DB_PATH;
    else process.env.TOPIC_THREADS_DB_PATH = previous;
    tmp.cleanup();
  }
});

test('runtime: pre-step injection and post-turn judge; invalid judge leaves the graph intact', async () => {
  const tmp = tempDb();
  const previous = process.env.TOPIC_THREADS_DB_PATH;
  process.env.TOPIC_THREADS_DB_PATH = tmp.file;
  const validJudge = {
    topic_id: 'T1',
    topic_summary: '外网接入与 DDNS（更新）',
    topic_update: '本轮确认端口映射打通',
    decisions: [],
    facts: [{ label: '端口映射', detail: '外网通过端口映射打通' }],
    confidence: 0.9,
  };
  let llmCalls = 0;
  const fakeLlm = {
    stream() {
      const call = ++llmCalls;
      const text = call === 1 ? JSON.stringify(validJudge) : 'not json';
      return (async function* () {
        yield { type: 'text-delta', index: 0, text };
        yield { type: 'finish', reason: { kind: 'stop' } };
      })();
    },
  };
  const modelService = { currentSelection: () => ({ provider: 'p', model: 'm' }) };
  const handlers = new Map();
  const cleanups = [];
  const makeChild = (names) => {
    const child = {
      effect(fn) { const dispose = fn(); if (typeof dispose === 'function') cleanups.push(dispose); return dispose; },
      get(name) {
        if (!names.includes(name)) return undefined;
        if (name === 'llm') return fakeLlm;
        if (name === 'agentDefaultModel') return modelService;
        return undefined;
      },
    };
    if (names.includes('llm')) child.llm = fakeLlm;
    if (names.includes('agentDefaultModel')) child.agentDefaultModel = modelService;
    return child;
  };
  const ctx = {
    logger: { warn() {}, error() {}, info() {} },
    inject(names, callback) { callback(makeChild(names)); },
    effect(fn) { const dispose = fn(); if (typeof dispose === 'function') cleanups.push(dispose); return dispose; },
    on(name, handler) {
      if (!handlers.has(name)) handlers.set(name, []);
      handlers.get(name).push(handler);
    },
  };

  let runtime = null;
  try {
    runtime = createRuntime(ctx, { settings: { judgeMode: 'dsh', autoInject: true, autoUpdate: true } });
    runtime.store.importGraph('dsh:s1', {
      nodes: [
        { id: 'T1', type: 'topic', label: '外网接入', summary: '端口映射与 DDNS', time: '12-01' },
        { id: 'D1', type: 'decision', label: '先做端口映射', summary: '先试端口映射', time: '12-01' },
      ],
      edges: [{ s: 'D1', t: 'T1', rel: '属于' }],
    });
    const session = { id: 's1', header: { delegationDepth: 0 }, requestHeader: () => undefined, deriveMessages: () => [] };
    const agent = { session, model: { current: () => undefined } };

    const preStep = handlers.get('agent/pre-step')[0];
    const human = { id: 'u0', role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '外网接入是怎么做的？' }] };
    const decision = await preStep(
      { agent, messages: [human], turn: 1, step: 1, signal: new AbortController().signal, modelSelection: {} },
      async () => ({ kind: 'enter', messages: [] }),
    );
    assert.equal(decision.kind, 'enter');
    assert.equal(decision.messages.length, 1);
    assert.match(decision.messages[0].content[0].text, /外网接入/);
    assert.equal(decision.messages[0].source.kind, 'plugin:dsh-topic-threads');

    const onEvent = handlers.get('session/event')[0];
    const ts = Date.now();
    const emitTurn = (turn, uId, aId, userText, assistantText, reason = { kind: 'completed' }) => {
      onEvent(session, { type: 'turn/start', time: ts, seq: turn * 10, data: { turn } });
      onEvent(session, { type: 'user/message', time: ts, seq: turn * 10 + 1, data: { content: [{ type: 'text', text: userText }], source: { kind: 'user' }, id: uId } });
      onEvent(session, { type: 'assistant/message', time: ts, seq: turn * 10 + 2, data: { turn, step: 1, message: { content: [{ type: 'text', text: assistantText }], id: aId } } });
      onEvent(session, { type: 'turn/end', time: ts, seq: turn * 10 + 3, data: { turn, reason } });
    };

    emitTurn(1, 'u1', 'a1', '外网端口是多少？', '外网 18080 映射到内网 8080');
    await waitFor(() => runtime.store.db.prepare('SELECT status FROM judged_turns WHERE session_id = ? AND turn = ?').get('s1', 1)?.status === 'done');
    const afterFirst = runtime.store.loadGraph('dsh:s1');
    assert.equal(afterFirst.nodes.find(n => n.id === 'T1').summary, '外网接入与 DDNS（更新）');
    assert.ok(afterFirst.nodes.find(n => n.id === 'T1').detail.includes('端口映射打通'));
    assert.equal(afterFirst.nodes.filter(n => n.type === 'fact').length, 1);
    assert.equal(runtime.store.loadMessages('dsh:s1').length, 2);
    assert.equal(afterFirst.nodes.length, 3);
    assert.equal(afterFirst.edges.length, 2);
    assert.equal(runtime.store.labelOf('dsh:s1'), '外网接入');

    emitTurn(2, 'u2', 'a2', '再确认一下', '确认完毕');
    await waitFor(() => runtime.store.db.prepare('SELECT status FROM judged_turns WHERE session_id = ? AND turn = ?').get('s1', 2)?.status === 'failed');
    const afterSecond = runtime.store.loadGraph('dsh:s1');
    assert.equal(afterSecond.nodes.filter(n => n.type === 'topic').length, 1, 'invalid judge output must not create a garbage topic');
    assert.equal(afterSecond.nodes.length, 3);
    assert.equal(runtime.store.loadMessages('dsh:s1').length, 4);
    assert.match(runtime.store.lastJudgeError('dsh:s1')?.error ?? '', /no valid JSON/);
  } finally {
    try { runtime?.store.close(); } catch { /* ignore */ }
    for (const dispose of cleanups) { try { dispose(); } catch { /* ignore */ } }
    if (previous === undefined) delete process.env.TOPIC_THREADS_DB_PATH;
    else process.env.TOPIC_THREADS_DB_PATH = previous;
    tmp.cleanup();
  }
});
