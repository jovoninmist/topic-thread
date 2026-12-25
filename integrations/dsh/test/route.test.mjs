import test from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '@topic-thread/core/store.js';
import { buildContext, buildContextForStore, routeTopics } from '@topic-thread/core/route.js';
import { detectDate, eventTm, normalizeTime } from '@topic-thread/core/util.js';
import { DEMO_GRAPH, tempDb } from './helpers.mjs';

test('date detection: real dates only, not numeric ranges', () => {
  assert.equal(detectDate('12-23 发生了什么？'), '12-23');
  assert.equal(detectDate('2026-12-16 发生了什么？'), '12-16');
  assert.equal(detectDate('2026年12月16日'), '12-16');
  assert.equal(detectDate('12月16日'), '12-16');
  assert.equal(detectDate('查看 3-5 个文件'), null);
  assert.equal(detectDate('1-2 个'), null);
  assert.equal(detectDate('12-23'), '12-23');
  assert.equal(normalizeTime('2026年12月23日 14:05'), '12-23 14:05');
  assert.equal(normalizeTime('12月23日'), '12-23');
  assert.equal(normalizeTime('12-23 14:05'), '12-23 14:05');
});

test('event timestamps: missing/null falls back to now, not epoch 0', () => {
  assert.match(eventTm(null), /^\d{2}-\d{2} \d{2}:\d{2}$/);
  assert.notEqual(eventTm(null), '01-01 08:00');
  assert.notEqual(eventTm(undefined), '01-01 08:00');
  assert.match(eventTm(1000), /^\d{2}-\d{2} \d{2}:\d{2}$/);
});

test('route: topic cards, children, cross-topic relation, date route', () => {
  const tmp = tempDb();
  const store = new Store(tmp.file);
  try {
    store.importGraph('s', DEMO_GRAPH);
    const result = buildContextForStore(store, 's', '外网端口后来怎么打通了？');
    assert.ok(result.topics.length > 0);
    assert.equal(result.topics[0].id, 'T1');
    assert.ok(result.context.includes('外网接入'));
    assert.ok(result.context.includes('18080'));
    assert.ok(result.context.includes('支撑'));

    const dateResult = buildContextForStore(store, 's', '12-23 当天发生了什么？');
    assert.ok(dateResult.context.includes('映射生效'));
    assert.ok(dateResult.topics.some(t => t.id === 'T1'));
    assert.equal(dateResult.date, '12-23');
  } finally {
    store.close();
    tmp.cleanup();
  }
});

test('route: raw-message fallback when no topic matches', () => {
  const tmp = tempDb();
  const store = new Store(tmp.file);
  try {
    store.importGraph('s', { nodes: [{ id: 'F1', type: 'fact', label: '无关事实', summary: 'x', time: '12-01' }], edges: [] });
    store.saveMessages('s', [{ role: 'human', text: '部署窗口定在周五凌晨', tm: '12-01' }]);
    const result = buildContextForStore(store, 's', '部署窗口是哪天');
    assert.equal(result.fallback, 'messages');
    assert.ok(result.context.includes('部署窗口'));
    assert.equal(result.topics.length, 0);
  } finally {
    store.close();
    tmp.cleanup();
  }
});

test('routeTopics ranks topics by overlap', () => {
  const graph = { nodes: DEMO_GRAPH.nodes, edges: DEMO_GRAPH.edges };
  const top = routeTopics(graph, '外网接入怎么做的', 2);
  assert.equal(top[0].id, 'T1');
});

test('buildContext does not load messages when topics match', () => {
  let called = 0;
  const result = buildContext({
    graph: DEMO_GRAPH,
    question: '外网接入怎么做的',
    loadMessages: () => { called++; return []; },
  });
  assert.ok(result.topics.length > 0);
  assert.equal(called, 0);
});
