/**
 * Host entry for the topic-threads plugin bundle.
 *
 * A local SQLite topic graph per conversation, automatic pre-step topic-card
 * injection, background post-turn judge updates, read-only tools, human
 * commands, and a loopback JSON API for the sidebar panel.
 */
import { createRuntime } from './lib/host/runtime.js';
import { registerTools } from './lib/host/tools.js';
import { registerCommands } from './lib/host/commands.js';
import { registerApi } from './lib/host/api.js';

export const name = 'topic-threads';

export function apply(ctx, config = {}) {
  try {
    const runtime = createRuntime(ctx, config);
    registerTools(runtime);
    registerCommands(runtime);
    registerApi(runtime);
  } catch (error) {
    try { ctx.logger?.error?.(`[topic-threads] failed to activate: ${String(error?.message ?? error)}`); } catch { /* ignore */ }
    throw error;
  }
}
