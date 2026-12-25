import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));

test('Codex plugin manifest follows the installed plugin shape', () => {
  const manifest = JSON.parse(readFileSync(join(root, '.codex-plugin/plugin.json'), 'utf8'));
  assert.equal(manifest.name, 'topic-thread');
  assert.equal(manifest.skills, './skills/');
  assert.ok(manifest.interface);
  assert.ok(manifest.interface.displayName);
  assert.ok(existsSync(join(root, 'skills/topic-thread/SKILL.md')));
});

test('Codex MCP config example references the stdio server', () => {
  const config = readFileSync(join(root, 'mcp-config.toml.example'), 'utf8');
  assert.match(config, /\[mcp_servers\.topic-thread\]/);
  assert.match(config, /topic-thread-mcp\.js/);
  assert.match(config, /--db/);
});
