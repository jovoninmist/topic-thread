import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '@topic-thread/core/store.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const hook = fileURLToPath(new URL('../hooks/user-prompt-submit.mjs', import.meta.url));

test('Claude plugin manifest and hook files are present', () => {
  const manifest = JSON.parse(readFileSync(join(root, '.claude-plugin/plugin.json'), 'utf8'));
  assert.equal(manifest.name, 'topic-thread');
  assert.ok(manifest.skills.includes('./skills/topic-thread'));
  assert.ok(manifest.skills.every(p => p));
  const hooks = JSON.parse(readFileSync(join(root, 'hooks/hooks.json'), 'utf8'));
  assert.ok(hooks.hooks.UserPromptSubmit);
  assert.equal(hooks.hooks.UserPromptSubmit[0].hooks[0].type, 'command');
  assert.match(hooks.hooks.UserPromptSubmit[0].hooks[0].command, /CLAUDE_PLUGIN_ROOT/);
  const mcp = JSON.parse(readFileSync(join(root, '.mcp.json'), 'utf8'));
  assert.ok(mcp.mcpServers['topic-thread']);
});

test('UserPromptSubmit hook prints a topic card for the claude session scope', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tt-claude-'));
  const db = join(dir, 'graph.db');
  const store = new Store(db);
  store.importGraph('claude:test-session', {
    nodes: [
      { id: 'T1', type: 'topic', label: '发布计划', summary: '周五发布，先灰度 10%', time: '12-23 10:00' },
      { id: 'D1', type: 'decision', label: '灰度比例', summary: '先灰度 10%', ev: '#1', time: '12-23 10:00' },
    ],
    edges: [{ src: 'D1', dst: 'T1', rel: '属于' }],
  }, { replace: true });
  store.saveMessages('claude:test-session', [{ role: 'human', text: '我们决定周五发布，先灰度 10%。', tm: '12-23 10:00' }]);
  store.close();

  try {
    const result = spawnSync(process.execPath, [hook], {
      input: JSON.stringify({ session_id: 'test-session', prompt: '灰度比例是多少？', hook_event_name: 'UserPromptSubmit' }),
      encoding: 'utf8',
      env: { ...process.env, TOPIC_THREAD_DB_PATH: db },
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /灰度比例/);
    assert.match(result.stdout, /发布计划/);

    const miss = spawnSync(process.execPath, [hook], {
      input: JSON.stringify({ session_id: 'other-session', prompt: '灰度比例是多少？' }),
      encoding: 'utf8',
      env: { ...process.env, TOPIC_THREAD_DB_PATH: db },
    });
    assert.equal(miss.status, 0, miss.stderr);
    assert.equal(miss.stdout, '');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
