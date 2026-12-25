import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CARD_HEADER, CARD_FOOTER, NODE_TYPES, EDGE_RELS, scopeFor } from '../src/index.js';

test('protocol constants are stable', () => {
  assert.equal(CARD_HEADER, '【历史话题卡｜自动检索，可能不相关，可忽略】');
  assert.equal(CARD_FOOTER, '【/历史话题卡】');
  assert.deepEqual(NODE_TYPES, ['topic', 'event', 'fact', 'decision']);
  assert.ok(EDGE_RELS.includes('属于'));
});

test('scopeFor requires a known host and a session id', () => {
  assert.equal(scopeFor('dsh', 'abc'), 'dsh:abc');
  assert.equal(scopeFor('claude', 'abc'), 'claude:abc');
  assert.throws(() => scopeFor('unknown', 'abc'), /unknown host/);
  assert.throws(() => scopeFor('dsh', ''), /sessionId/);
});

test('graph JSON schema parses and describes required node fields', () => {
  const schema = JSON.parse(readFileSync(new URL('../schema/topic.schema.json', import.meta.url), 'utf8'));
  assert.equal(schema.$schema, 'https://json-schema.org/draft/2020-12/schema');
  assert.deepEqual(schema.$defs.node.required, ['id', 'type', 'label']);
  assert.deepEqual(schema.$defs.edge.required, ['src', 'dst', 'rel']);
});
