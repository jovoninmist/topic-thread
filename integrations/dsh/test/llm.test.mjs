import test from 'node:test';
import assert from 'node:assert/strict';
import { completeDsh } from '@topic-thread/core/llm.js';

const route = { provider: 'test-provider', model: 'deepseek-flash' };
const good = '{"topic_id":"__skip__"}';

function runOnce(chunks) {
  return (async function* () {
    for (const chunk of chunks) yield chunk;
  })();
}

test('llm: DSH judge turns reasoning off when the route supports it', async () => {
  const calls = [];
  const llm = {
    async resolveModelInfo() {
      return { reasoning: { efforts: [{ id: 'off' }, { id: 'high' }], defaultEffort: 'high' } };
    },
    stream(options) {
      calls.push({ ...options });
      return runOnce([
        { type: 'text-delta', index: 0, text: good },
        { type: 'finish', reason: { kind: 'stop' } },
      ]);
    },
  };
  const text = await completeDsh(llm, route, { prompt: 'p', maxTokens: 1200, timeoutMs: 2000 });
  assert.equal(text, good);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].reasoningEffort, 'off');
});

test('llm: DSH judge retries once after max-tokens or empty text', async () => {
  const calls = [];
  const llm = {
    async resolveModelInfo() {
      return { reasoning: { efforts: [{ id: 'off' }, { id: 'high' }] } };
    },
    stream(options) {
      calls.push({ ...options });
      if (calls.length === 1) {
        return runOnce([
          { type: 'reasoning-delta', index: 0, text: 'thinking about the prompt ...' },
          { type: 'finish', reason: { kind: 'max-tokens' } },
        ]);
      }
      return runOnce([
        { type: 'text-delta', index: 0, text: good },
        { type: 'finish', reason: { kind: 'stop' } },
      ]);
    },
  };
  const text = await completeDsh(llm, route, { prompt: 'p', maxTokens: 600, timeoutMs: 2000 });
  assert.equal(text, good);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].maxTokens, 600);
  assert.equal(calls[1].maxTokens, 1200);
  assert.equal(calls[1].reasoningEffort, 'off');

  const emptyCalls = [];
  const emptyLlm = {
    stream(options) {
      emptyCalls.push({ ...options });
      return emptyCalls.length === 1
        ? runOnce([{ type: 'finish', reason: { kind: 'stop' } }])
        : runOnce([{ type: 'text-delta', text: good }, { type: 'finish', reason: { kind: 'stop' } }]);
    },
  };
  const retried = await completeDsh(emptyLlm, route, { prompt: 'p', maxTokens: 600, timeoutMs: 2000 });
  assert.equal(retried, good);
  assert.equal(emptyCalls.length, 2);
  assert.equal(emptyCalls[1].maxTokens, 1200);
  assert.equal(emptyCalls[0].reasoningEffort, undefined);
});

test('llm: DSH judge reports a useful error after the retry is also cut off', async () => {
  const llm = {
    stream() {
      return runOnce([
        { type: 'reasoning-delta', text: 'only reasoning' },
        { type: 'finish', reason: { kind: 'max-tokens' } },
      ]);
    },
  };
  await assert.rejects(
    () => completeDsh(llm, route, { prompt: 'p', maxTokens: 600, timeoutMs: 2000 }),
    /hit maxTokens \(1200\) before completing/,
  );

  const emptyLlm = {
    stream() {
      return runOnce([{ type: 'finish', reason: { kind: 'stop' } }]);
    },
  };
  await assert.rejects(
    () => completeDsh(emptyLlm, route, { prompt: 'p', maxTokens: 600, timeoutMs: 2000 }),
    /returned empty text \(maxTokens=1200/,
  );
});
