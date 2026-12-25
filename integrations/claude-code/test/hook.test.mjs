import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '@topic-thread/core/store.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const hook = fileURLToPath(new URL('../hooks/user-prompt-submit.mjs', import.meta.url));
const stopHook = fileURLToPath(new URL('../hooks/stop.mjs', import.meta.url));

function runStop(input, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [stopHook], { env });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', chunk => { stdout += chunk; });
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', status => resolve({ status, stdout, stderr }));
    child.stdin.end(input);
  });
}

function mockJudgeServer() {
  return import('node:http').then(async ({ default: http }) => {
    const judge = {
      topic_id: '__new__', new_label: '发布计划', topic_summary: '周五发布，先灰度 10%',
      decisions: [{ label: '灰度比例', detail: '先灰度 10%，下周一全量' }], facts: [], confidence: 0.9,
    };
    const server = http.createServer((req, res) => {
      req.resume();
      req.on('end', () => {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(judge) } }] }));
      });
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    return { url: `http://127.0.0.1:${server.address().port}/v1`, close: () => new Promise(resolve => server.close(resolve)) };
  });
}

test('Stop hook ingests the last real transcript turn through the explicit judge endpoint', async () => {
  const judge = await mockJudgeServer();
  const dir = mkdtempSync(join(tmpdir(), 'tt-claude-stop-'));
  const db = join(dir, 'graph.db');
  const transcript = join(dir, 'session.jsonl');
  const lines = [
    { type: 'user', message: { role: 'user', content: '第一轮问题' }, isSidechain: false },
    { type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: '第一轮回答' }] }, isSidechain: false },
    { type: 'user', message: { role: 'user', content: '我们决定周五发布，先灰度 10%。' }, isSidechain: false },
    { type: 'user', message: { role: 'user', content: '【历史话题卡｜自动检索，可能不相关，可忽略】...' }, isSidechain: false },
    { type: 'assistant', message: { role: 'assistant', content: [{ type: 'thinking', thinking: 'hidden' }, { type: 'text', text: '好的，周五发布，先灰度 10%。' }] }, isSidechain: false },
  ];
  writeFileSync(transcript, lines.map(o => JSON.stringify(o)).join('\n') + '\n');
  try {
    const env = { ...process.env, TOPIC_THREAD_DB_PATH: db, TOPIC_THREAD_JUDGE_BASE_URL: judge.url, TOPIC_THREAD_JUDGE_MODEL: 'mock-judge' };
    const hookResult = await runStop(JSON.stringify({ session_id: 'stop-session', transcript_path: transcript, stop_hook_active: false }), env);
    assert.equal(hookResult.status, 0, hookResult.stderr);
    assert.equal(hookResult.stdout, '');
    const fsStore = new Store(db);
    try {
      const stats = fsStore.stats('claude:stop-session');
      assert.equal(stats.messages, 2);
      assert.equal(stats.nodes, 2);
      const judged = fsStore.db.prepare('SELECT status FROM judged_turns WHERE session_id = ? AND turn = 2').get('claude:stop-session');
      assert.equal(judged.status, 'done');
    } finally {
      fsStore.close();
    }

    const second = await runStop(JSON.stringify({ session_id: 'stop-session', transcript_path: transcript, stop_hook_active: false }), env);
    assert.equal(second.status, 0, second.stderr);
    const fsStore2 = new Store(db);
    try {
      assert.equal(fsStore2.stats('claude:stop-session').messages, 2);
    } finally {
      fsStore2.close();
    }
  } finally {
    await judge.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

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
