import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '@topic-thread/core/store.js';
import { createRpcHandler, WRITE_TOOLS } from '../src/server.js';
import { startMockJudge } from './mock-judge-server.mjs';

test('MCP write tool is opt-in and topic_ingest judges a turn through the configured endpoint', async () => {
  const judge = await startMockJudge();
  const dir = mkdtempSync(join(tmpdir(), 'tt-mcp-ingest-'));
  const store = new Store(join(dir, 'graph.db'));
  const oldBase = process.env.TOPIC_THREAD_JUDGE_BASE_URL;
  const oldModel = process.env.TOPIC_THREAD_JUDGE_MODEL;
  process.env.TOPIC_THREAD_JUDGE_BASE_URL = judge.url;
  process.env.TOPIC_THREAD_JUDGE_MODEL = 'mock-judge';
  try {
    const readOnly = createRpcHandler(store, { defaultScope: 'codex:ingest-test' });
    const listReadOnly = await readOnly({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
    assert.equal(listReadOnly.result.tools.length, 7);
    assert.equal(WRITE_TOOLS.length, 1);

    const readOnlyCall = await readOnly({
      jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'topic_ingest', arguments: { user_text: 'u', assistant_text: 'a', turn: 1 } },
    });
    assert.equal(readOnlyCall.result.isError, true);
    assert.match(readOnlyCall.result.content[0].text, /disabled/);

    const handle = createRpcHandler(store, { defaultScope: 'codex:ingest-test', allowWrite: true });
    const list = await handle({ jsonrpc: '2.0', id: 3, method: 'tools/list' });
    assert.equal(list.result.tools.length, 8);
    assert.ok(list.result.tools.some(t => t.name === 'topic_ingest'));

    const ingested = await handle({
      jsonrpc: '2.0', id: 4, method: 'tools/call',
      params: { name: 'topic_ingest', arguments: { user_text: '我们决定周五发布，先灰度 10%。', assistant_text: '好的。', turn: 1 } },
    });
    assert.equal(ingested.result.isError, false, ingested.result.content[0].text);
    const parsed = JSON.parse(ingested.result.content[0].text);
    assert.equal(parsed.skipped, false);

    const stats = store.stats('codex:ingest-test');
    assert.equal(stats.nodes, 2);
    assert.equal(stats.messages, 2);
  } finally {
    if (oldBase === undefined) delete process.env.TOPIC_THREAD_JUDGE_BASE_URL; else process.env.TOPIC_THREAD_JUDGE_BASE_URL = oldBase;
    if (oldModel === undefined) delete process.env.TOPIC_THREAD_JUDGE_MODEL; else process.env.TOPIC_THREAD_JUDGE_MODEL = oldModel;
    store.close();
    await judge.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
