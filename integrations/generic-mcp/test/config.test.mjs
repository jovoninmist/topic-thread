import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));

test('generic MCP config example points at the stdio server', () => {
  const config = JSON.parse(readFileSync(join(root, 'mcp-config.example.json'), 'utf8'));
  const server = config.mcpServers['topic-thread'];
  assert.equal(server.command, 'node');
  assert.ok(server.args.some(arg => arg.includes('topic-thread-mcp.js')));
  assert.ok(server.args.includes('--db'));
});
