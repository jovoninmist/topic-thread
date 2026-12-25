import test from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '@topic-thread/core/store.js';
import { applyJudgeResult, buildJudgePrompt, parseJudgeResult } from '@topic-thread/core/judge.js';
import { tempDb } from './helpers.mjs';

test('judge: parses noisy JSON and rejects unusable output', () => {
  const good = parseJudgeResult('好的，结果如下：\n```json\n{"topic_id":"T1","topic_summary":"更新","facts":[{"label":"端口","detail":"18080"}],"confidence":0.8}\n```');
  assert.equal(good.topic_id, 'T1');
  assert.equal(good.topic_summary, '更新');
  assert.equal(good.facts.length, 1);
  assert.equal(parseJudgeResult('not json'), null);
  assert.equal(parseJudgeResult('{"facts":[]}'), null);
  assert.equal(parseJudgeResult('[]'), null);
});

test('judge: prompt keeps literal user text and includes both roles', () => {
  const prompt = buildJudgePrompt({
    userText: '用户说 {assistant} 应为字面量',
    assistantText: '助手回答端口 18080',
    topics: [{ id: 'T1', label: '外网接入', summary: '端口映射' }],
  });
  assert.ok(prompt.includes('用户说 {assistant} 应为字面量'));
  assert.ok(prompt.includes('助手回答端口 18080'));
  assert.ok(prompt.includes('T1｜外网接入｜端口映射'));
});

test('judge: new topic, children, evidence, then merge and topic update', () => {
  const tmp = tempDb();
  const store = new Store(tmp.file);
  try {
    const first = applyJudgeResult(store, 's', {
      topic_id: '__new__',
      new_label: '发布计划',
      topic_summary: '周五发布',
      topic_update: '先灰度',
      decisions: [{ label: '周五发布', detail: '决定周五发布' }],
      facts: [{ label: '灰度', detail: '先 10% 灰度' }],
    }, { userIndices: [1], assistantIndex: 2, tm: '12-23 14:00' });
    assert.equal(first.skipped, false);
    const graph = store.loadGraph('s');
    assert.equal(graph.nodes.length, 3);
    assert.equal(graph.edges.length, 2);
    const topic = graph.nodes.find(n => n.type === 'topic');
    assert.equal(topic.detail, '先灰度');
    assert.equal(topic.ev, '#1,#2');
    const fact = graph.nodes.find(n => n.type === 'fact');
    assert.equal(fact.label, '灰度');
    assert.equal(fact.ev, '#1,#2');
    assert.equal(fact.summary, '先 10% 灰度');

    const second = applyJudgeResult(store, 's', {
      topic_id: topic.id,
      topic_summary: '改为下周二发布',
      topic_update: '改期',
      decisions: [{ label: '周五发布', detail: '改为下周二发布' }],
      facts: [{ label: '灰度', detail: '扩大到 50%' }],
    }, { userIndices: [3], assistantIndex: 4, tm: '12-24 09:00', now: Date.now() });
    assert.equal(second.skipped, false);
    const after = store.loadGraph('s');
    assert.equal(after.nodes.length, 3, 'same-label decision/fact must merge, not create duplicates');
    const topic2 = after.nodes.find(n => n.type === 'topic');
    assert.equal(topic2.summary, '改为下周二发布');
    assert.ok(topic2.history.some(h => h.summary === '周五发布'));
    assert.ok(topic2.detail.includes('改期'));
    const decision2 = after.nodes.find(n => n.type === 'decision');
    assert.equal(decision2.summary, '改为下周二发布');
    assert.ok(decision2.history.length >= 1);
    assert.equal(decision2.ev, '#1,#2,#3,#4');
  } finally {
    store.close();
    tmp.cleanup();
  }
});

test('judge: invalid or empty new topic never adds a topic', () => {
  const tmp = tempDb();
  const store = new Store(tmp.file);
  try {
    for (const result of [
      { topic_id: '__new__', new_label: '', facts: [{ label: '事实', detail: 'x' }] },
      { topic_id: 'T999', new_label: '', facts: [{ label: '事实', detail: 'x' }] },
      { topic_id: '__skip__' },
    ]) {
      const applied = applyJudgeResult(store, 's', result, { userIndices: [1], assistantIndex: 2, tm: '12-23 14:00' });
      assert.equal(applied.skipped, true);
    }
    assert.equal(store.loadGraph('s').nodes.length, 0);
  } finally {
    store.close();
    tmp.cleanup();
  }
});

test('judge: a valid new_label can create a topic even with a stale id', () => {
  const tmp = tempDb();
  const store = new Store(tmp.file);
  try {
    const applied = applyJudgeResult(store, 's', {
      topic_id: 'T999',
      new_label: '新话题',
      topic_summary: '新摘要',
      facts: [{ label: '事实', detail: '细节' }],
    }, { userIndices: [1], assistantIndex: 2, tm: '12-23 14:00' });
    assert.equal(applied.skipped, false);
    const graph = store.loadGraph('s');
    assert.equal(graph.nodes.filter(n => n.type === 'topic').length, 1);
    assert.equal(graph.nodes.find(n => n.type === 'topic').label, '新话题');
  } finally {
    store.close();
    tmp.cleanup();
  }
});
