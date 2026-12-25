import { Settings } from './settings.js';
import { completeLocal } from './llm.js';

/**
 * Explicit judge provider for non-DSH hosts (CLI/MCP write path).
 *
 * It deliberately does not silently use a localhost default: an env endpoint
 * must be configured. DSH's own adapter continues to use judgeMode=dsh and
 * the current DSH environment model.
 *
 * Env:
 *   TOPIC_THREAD_JUDGE_BASE_URL / TOPIC_THREADS_JUDGE_BASE_URL / OPENAI_BASE_URL
 *   TOPIC_THREAD_JUDGE_MODEL    / TOPIC_THREADS_JUDGE_MODEL
 *   TOPIC_THREADS_JUDGE_API_KEY or TOPIC_THREAD_JUDGE_API_KEY (auth header)
 */
export function judgeProviderFromEnv(store, env = process.env) {
  const base = env.TOPIC_THREAD_JUDGE_BASE_URL || env.TOPIC_THREADS_JUDGE_BASE_URL || env.OPENAI_BASE_URL || '';
  if (!base) {
    throw new Error('judge endpoint not configured for this host; set TOPIC_THREAD_JUDGE_BASE_URL (or OPENAI_BASE_URL) and optionally TOPIC_THREAD_JUDGE_MODEL');
  }
  const stored = new Settings(store).get();
  const model = env.TOPIC_THREAD_JUDGE_MODEL || env.TOPIC_THREADS_JUDGE_MODEL || stored.judgeModel;
  if (!model) throw new Error('judge model not configured; set TOPIC_THREAD_JUDGE_MODEL');
  const settings = {
    ...stored,
    judgeMode: 'local',
    judgeBaseUrl: base,
    judgeModel: model,
  };
  return {
    model: `${model} @ ${base}`,
    settings,
    complete: (prompt) => completeLocal(settings, {
      prompt,
      maxTokens: settings.judgeMaxTokens,
      timeoutMs: settings.judgeTimeoutMs,
    }),
  };
}
