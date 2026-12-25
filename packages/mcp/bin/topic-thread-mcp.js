#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { defaultDbPath } from '@topic-thread/core/paths.js';
import { serveStdio } from '../src/server.js';

const VERSION = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
const USAGE = `topic-thread-mcp — stdio MCP server (read-only)

Usage: topic-thread-mcp [--db <path>] [--scope <scope>] [--allow-write]

The server speaks newline-delimited JSON-RPC over stdin/stdout.
Do not print logs to stdout; send diagnostics to stderr.
Default DB: $TOPIC_THREAD_DB_PATH or ~/.topic-thread/graph.db.
`;

let values;
try {
  ({ values } = parseArgs({
    options: {
      db: { type: 'string' },
      scope: { type: 'string' },
      'allow-write': { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
      version: { type: 'boolean', default: false },
    },
    allowPositionals: false,
  }));
} catch (error) {
  process.stderr.write(`topic-thread-mcp: ${String(error?.message ?? error)}\n`);
  process.exit(1);
}

if (values.help) {
  process.stdout.write(USAGE);
  process.exit(0);
}
if (values.version) {
  process.stdout.write(VERSION + '\n');
  process.exit(0);
}

try {
  process.exitCode = await serveStdio({
    dbPath: values.db || defaultDbPath(),
    defaultScope: values.scope || '',
    allowWrite: Boolean(values['allow-write']),
    debug: (message) => process.stderr.write(`topic-thread-mcp: ${message}\n`),
  });
} catch (error) {
  process.stderr.write(`topic-thread-mcp: ${String(error?.message ?? error)}\n`);
  process.exitCode = 1;
}
