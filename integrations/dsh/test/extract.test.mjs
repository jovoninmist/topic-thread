import test from 'node:test';
import assert from 'node:assert/strict';
import { buildGraph, renderChunk } from '@topic-thread/core/extract.js';

const messages = [
  { role: 'human', text: '先支持 USDC 收款', tm: '12-10 10:00' },
  { role: 'ai', text: '改到先支持法币收款', tm: '12-20 09:00' },
];

test('extract: merges same label across chunks, keeps history, scrubs secrets, normalizes time', async () => {
  const outputs = [
    { nodes: [{ type: 'decision', label: '采用稳定币', summary: '先支持 USDC 收款', time: '12-10', ev: '#1' }], edges: [] },
    {
      nodes: [
        { type: 'decision', label: '采用 稳定币', summary: '改为先支持法币收款', time: '2026年12月20日', ev: '#2' },
        { type: 'fact', label: '法币', summary: 'token=abc123', detail: 'password=p@ss' },
      ],
      edges: [{ from: '法币', to: '采用 稳定币', rel: '属于' }],
    },
  ];
  let call = 0;
  const result = await buildGraph(messages, async () => JSON.stringify(outputs[call++]), { chunkSize: 1 });
  assert.equal(result.chunks, 2);
  assert.equal(result.failedChunks, 0);
  assert.equal(result.nodes.length, 2);
  const decision = result.nodes.find(n => n.type === 'decision');
  assert.equal(result.nodes.filter(n => n.type === 'decision').length, 1);
  assert.equal(decision.summary, '改为先支持法币收款');
  assert.equal(decision.time, '12-20');
  assert.equal(decision.history[0].summary, '先支持 USDC 收款');
  const fact = result.nodes.find(n => n.type === 'fact');
  assert.equal(fact.summary, '[脱敏]');
  assert.equal(fact.detail, '[脱敏]');
  assert.equal(result.edges.length, 1);
  assert.equal(result.edges[0].s, 'F1');
  assert.equal(result.edges[0].t, 'D1');
});

test('extract: invalid JSON/array chunks are counted, not crashed', async () => {
  let call = 0;
  const result = await buildGraph(messages, async () => (call++ === 0 ? '[]' : 'not json'), { chunkSize: 1 });
  assert.equal(result.nodes.length, 0);
  assert.equal(result.failedChunks, 2);
});

test('extract: thrown model errors are counted', async () => {
  const result = await buildGraph(messages, async () => { throw new Error('endpoint down'); }, { chunkSize: 1 });
  assert.equal(result.failedChunks, 2);
  assert.match(result.lastError, /endpoint down/);
});

test('extract: renderChunk numbers messages 1-based', () => {
  const text = renderChunk(messages, 5);
  assert.match(text, /#5 \[12-10 10:00\] 用户/);
  assert.match(text, /#6 \[12-20 09:00\] 助手/);
});
