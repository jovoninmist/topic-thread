import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { expandHome } from './util.js';

/** Shared default local database path for CLI / MCP / future adapters. */
export function defaultDbPath(env = process.env) {
  const configured = env.TOPIC_THREAD_DB_PATH || env.TOPIC_THREAD_DB;
  if (configured) return resolve(expandHome(configured));
  return join(homedir(), '.topic-thread', 'graph.db');
}
