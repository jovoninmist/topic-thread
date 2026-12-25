import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '@topic-thread/core/store.js';

const bin = fileURLToPath(new URL('../bin/topic-thread.js', import.meta.url));

function seed(file) {
  const store = new Store(file);
  const scope = 'dsh:cli-test';
  store.importGraph(scope, {
    nodes: [
      { id: 'T1', type: 'topic', label: '发布计划', summary: '周五发布，先灰度 10%，下周一全量', time: '12-23 10:00' },
      { id: 'D1', type: 'decision', label: '灰度比例', summary: '先灰度 10%', time: '12-23 10:00', ev: '#1' },
    ],
    edges: [{ src: 'D1', dst: 'T1', rel: '属于' }],
  }, { replace: true });
  store.saveMessages(scope, [
    { role: 'human', text: '我们决定周五发布，先灰度 10%，下周一全量。', tm: '12-23 10:00' },
  ]);
  store.close();
  return scope;
}

function run(file, args) {
  return spawnSync(process.execPath, [bin, ...args, '--db', file], { encoding: 'utf8' });
}

test('CLI route/search/stats/evidence work against the shared core', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tt-cli-'));
  const file = join(dir, 'graph.db');
  try {
    const scope = seed(file);
    const route = run(file, ['route', '灰度比例是多少？', '--scope', scope]);
    assert.equal(route.status, 0, route.stderr);
    assert.match(route.stdout, /发布计划|灰度比例/);

    const search = run(file, ['search', '灰度', '--scope', scope]);
    assert.equal(search.status, 0, search.stderr);
    assert.ok(JSON.parse(search.stdout).some(node => node.id === 'D1'));

    const stats = run(file, ['stats', '--scope', scope]);
    assert.equal(stats.status, 0, stats.stderr);
    assert.equal(JSON.parse(stats.stdout).nodes, 2);
    assert.equal(JSON.parse(stats.stdout).messages, 1);

    const evidence = run(file, ['evidence', 'D1', '--scope', scope]);
    assert.equal(evidence.status, 0, evidence.stderr);
    assert.match(JSON.parse(evidence.stdout).messages[0].text, /灰度 10%/);

    const scopes = run(file, ['scopes']);
    assert.equal(scopes.status, 0, scopes.stderr);
    assert.equal(JSON.parse(scopes.stdout)[0].scope, scope);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('CLI refuses ambiguous scope and unknown commands', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tt-cli-'));
  const file = join(dir, 'graph.db');
  try {
    const store = new Store(file);
    store.importGraph('dsh:a', { nodes: [{ id: 'T1', type: 'topic', label: 'A' }], edges: [] });
    store.importGraph('dsh:b', { nodes: [{ id: 'T1', type: 'topic', label: 'B' }], edges: [] });
    store.close();
    const ambiguous = run(file, ['stats']);
    assert.equal(ambiguous.status, 0, ambiguous.stderr);
    assert.equal(JSON.parse(ambiguous.stdout).scope, null);
    const route = run(file, ['route', 'A']);
    assert.equal(route.status, 1);
    assert.match(route.stderr, /multiple scopes/);
    const unknown = run(file, ['nope']);
    assert.equal(unknown.status, 1);
    assert.match(unknown.stderr, /unknown command/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('CLI import writes a graph and protects existing scopes', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tt-cli-'));
  const file = join(dir, 'graph.db');
  const graphFile = join(dir, 'graph.json');
  try {
    writeFileSync(graphFile, JSON.stringify({ nodes: [{ id: 'T1', type: 'topic', label: '导入的话题' }], edges: [] }));
    const first = run(file, ['import', graphFile, '--scope', 'codex:test']);
    assert.equal(first.status, 0, first.stderr);
    assert.equal(JSON.parse(first.stdout).nodes, 1);
    const second = run(file, ['import', graphFile, '--scope', 'codex:test']);
    assert.equal(second.status, 1);
    assert.match(second.stderr, /already has nodes/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
