import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));

test('Hermes adapter ships a skill and an MCP config block', () => {
  assert.ok(existsSync(join(root, 'skills/topic-thread/SKILL.md')));
  const skill = readFileSync(join(root, 'skills/topic-thread/SKILL.md'), 'utf8');
  assert.match(skill, /name: topic-thread/);
  const config = readFileSync(join(root, 'mcp-config.yaml.example'), 'utf8');
  assert.match(config, /mcp_servers:/);
  assert.match(config, /topic-thread:/);
  assert.match(config, /topic-thread-mcp\.js/);
  assert.match(config, /enabled: true/);
});
