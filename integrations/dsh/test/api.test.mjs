import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { Store } from '@topic-thread/core/store.js';
import { Settings } from '@topic-thread/core/settings.js';
import { createApiHandler } from '../lib/host/api.js';
import { DEMO_GRAPH, tempDb } from './helpers.mjs';

async function readJson(response) {
  return { status: response.status, data: await response.json() };
}

test('api: read endpoints, settings write, judge test, validation', async () => {
  const tmp = tempDb();
  const store = new Store(tmp.file);
  const settings = new Settings(store, {});
  let judgeCalls = 0;
  const runtime = {
    store,
    settings,
    dbPath: tmp.file,
    version: 'test',
    async complete() { judgeCalls++; return '{"ok":true}'; },
  };
  store.importGraph('dsh:s1', DEMO_GRAPH);
  store.saveMessages('dsh:s1', [
    { role: 'human', text: '外网端口是多少', tm: '12-23 14:00' },
    { role: 'ai', text: '外网 18080', tm: '12-23 14:01' },
  ]);
  store.setMeta('label:dsh:s1', '测试会话');

  const handler = createApiHandler(runtime);
  const server = createServer((req, res) => { handler(req, res); });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const q = encodeURIComponent('dsh:s1');
  try {
    const scopes = await readJson(await fetch(`${base}/topic-threads/api/scopes`));
    assert.equal(scopes.status, 200);
    assert.equal(scopes.data.scopes[0].scope, 'dsh:s1');
    assert.equal(scopes.data.dbPath, tmp.file);

    const graph = await readJson(await fetch(`${base}/topic-threads/api/graph?scope=${q}`));
    assert.equal(graph.status, 200);
    assert.equal(graph.data.label, '测试会话');
    assert.equal(graph.data.nodes.length, 5);
    assert.equal(graph.data.stats.messages, 2);

    const search = await readJson(await fetch(`${base}/topic-threads/api/search?scope=${q}&q=${encodeURIComponent('公网')}`));
    assert.equal(search.data.nodes[0].id, 'F1');

    const evidence = await readJson(await fetch(`${base}/topic-threads/api/evidence?scope=${q}&id=E1`));
    assert.equal(evidence.data.found, 1);
    assert.equal(evidence.data.messages[0].text, '外网端口是多少');

    const settingsGet = await readJson(await fetch(`${base}/topic-threads/api/settings?scope=${q}`));
    assert.equal(settingsGet.status, 200);
    assert.equal(settingsGet.data.settings.autoInject, true);

    const saved = await readJson(await fetch(`${base}/topic-threads/api/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patch: { autoInject: false, maxCards: 3 } }),
    }));
    assert.equal(saved.status, 200);
    assert.equal(saved.data.settings.autoInject, false);
    assert.equal(settings.get().maxCards, 3);

    const bad = await readJson(await fetch(`${base}/topic-threads/api/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patch: { maxCards: 99 } }),
    }));
    assert.equal(bad.status, 400);

    const testJudge = await readJson(await fetch(`${base}/topic-threads/api/test-judge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    }));
    assert.equal(testJudge.status, 200);
    assert.equal(testJudge.data.ok, true);
    assert.equal(judgeCalls, 1);
  } finally {
    await new Promise(resolve => server.close(resolve));
    store.close();
    tmp.cleanup();
  }
});
