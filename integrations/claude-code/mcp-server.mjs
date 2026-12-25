#!/usr/bin/env node
import { serveStdio } from '@topic-thread/mcp/src/server.js';
import { defaultDbPath } from '@topic-thread/core/paths.js';

await serveStdio({
  dbPath: defaultDbPath(),
  defaultScope: process.env.TOPIC_THREAD_SCOPE || '',
});
