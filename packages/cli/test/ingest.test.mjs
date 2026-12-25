import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startMockJudge } from './mock-judge-server.mjs';

const bin = fileURLToPath(new URL('../bin/topic-thread.js', import.meta.url));

function runAsync(args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [bin, ...args], options);
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', chunk => { stdout += chunk; });
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', status => resolve({ status, stdout, stderr }));
  });
}

test('CLI ingest stores a turn, judges it with the configured endpoint, and creates a graph', async () => {
  const judge = await startMockJudge();
  const dir = mkdtempSync(join(tmpdir(), 'tt-cli-ingest-'));
  const file = join(dir, 'graph.db');
  try {
    const result = await runAsync(['ingest', '--db', file, '--scope', 'codex:ingest-test', '--turn', '1', '--user', '我们决定周五发布，先灰度 10%。', '--assistant', '好的，周五发布，先灰度 10%。'], {
      env: { ...process.env, TOPIC_THREAD_JUDGE_BASE_URL: judge.url, TOPIC_THREAD_JUDGE_MODEL: 'mock-judge' },
    });
    assert.equal(result.status, 0, result.stderr);
    const ingested = JSON.parse(result.stdout);
    assert.equal(ingested.skipped, false);
    assert.ok(ingested.topic_id);

    const stats = await runAsync(['stats', '--db', file, '--scope', 'codex:ingest-test']);
    assert.equal(stats.status, 0, stats.stderr);
    const parsed = JSON.parse(stats.stdout);
    assert.equal(parsed.messages, 2);
    assert.equal(parsed.nodes, 2);
    assert.equal(parsed.scopes[0].label, '发布计划');
  } finally {
    await judge.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('CLI ingest refuses without an explicit judge endpoint', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tt-cli-ingest-'));
  try {
    const env = { ...process.env };
    delete env.TOPIC_THREAD_JUDGE_BASE_URL;
    delete env.TOPIC_THREADS_JUDGE_BASE_URL;
    delete env.OPENAI_BASE_URL;
    const result = spawnSync(process.execPath, [bin, 'ingest', '--db', join(dir, 'graph.db'), '--scope', 'codex:no-judge', '--turn', '1', '--user', 'u', '--assistant', 'a'], { encoding: 'utf8', env });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /judge endpoint not configured/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
