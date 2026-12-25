import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '@topic-thread/core/store.js';
import { createRpcHandler, TOOLS } from '../src/server.js';

const bin = fileURLToPath(new URL('../bin/topic-thread-mcp.js', import.meta.url));

function seed(file) {
  const store = new Store(file);
  const scope = 'dsh:mcp-test';
  store.importGraph(scope, {
    nodes: [
      { id: 'T1', type: 'topic', label: '发布计划', summary: '周五发布，先灰度 10%' },
      { id: 'D1', type: 'decision', label: '灰度比例', summary: '先灰度 10%', ev: '#1' },
    ],
    edges: [{ src: 'D1', dst: 'T1', rel: '属于' }],
  }, { replace: true });
  store.saveMessages(scope, [{ role: 'human', text: '我们决定周五发布，先灰度 10%。', tm: '12-23 10:00' }]);
  return { store, scope };
}

test('MCP handler exposes seven read-only tools and routes/evidence via JSON-RPC', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'tt-mcp-'));
  const file = join(dir, 'graph.db');
  const seeded = seed(file);
  try {
    const handle = createRpcHandler(seeded.store, { defaultScope: seeded.scope });
    const init = await handle({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } });
    assert.equal(init.result.serverInfo.name, 'topic-thread');
    assert.equal(init.result.capabilities.tools.listChanged, false);

    const list = await handle({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
    assert.equal(list.result.tools.length, 7);
    assert.equal(list.result.tools.find(t => t.name === 'topic_route').annotations.readOnlyHint, true);
    assert.equal(TOOLS.length, 7);

    const routed = await handle({
      jsonrpc: '2.0', id: 3, method: 'tools/call',
      params: { name: 'topic_route', arguments: { question: '灰度比例是多少？' } },
    });
    assert.equal(routed.result.isError, false);
    assert.match(routed.result.content[0].text, /灰度/);

    const evidence = await handle({
      jsonrpc: '2.0', id: 4, method: 'tools/call',
      params: { name: 'topic_evidence', arguments: { node_id: 'D1' } },
    });
    assert.equal(evidence.result.isError, false);
    assert.match(evidence.result.content[0].text, /灰度 10%/);

    const unknown = await handle({ jsonrpc: '2.0', id: 5, method: 'nope' });
    assert.equal(unknown.error.code, -32601);

    const notification = await handle({ jsonrpc: '2.0', method: 'notifications/initialized' });
    assert.equal(notification, null);
  } finally {
    seeded.store.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('MCP stdio server responds to initialize/tools/list/tools/call', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tt-mcp-'));
  const file = join(dir, 'graph.db');
  const seeded = seed(file);
  try {
    const input = [
      JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'test', version: '1' } } }),
      JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
      JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }),
      JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'topic_stats', arguments: { scope: seeded.scope } } }),
    ].join('\n') + '\n';
    const result = spawnSync(process.execPath, [bin, '--db', file], { input, encoding: 'utf8', timeout: 15000 });
    assert.equal(result.status, 0, result.stderr);
    const lines = result.stdout.trim().split('\n').map(line => JSON.parse(line));
    assert.equal(lines.length, 3);
    assert.equal(lines[0].id, 1);
    assert.equal(lines[1].result.tools.length, 7);
    assert.equal(lines[2].result.isError, false);
    assert.match(lines[2].result.content[0].text, /"nodes": 2/);
  } finally {
    seeded.store.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
