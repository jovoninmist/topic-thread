/**
 * Model access for the judge/extraction calls.
 *
 * local: an explicitly configured OpenAI-compatible endpoint. No credential is
 *        sent unless the user explicitly sets TOPIC_THREADS_JUDGE_API_KEY or
 *        TOPIC_THREAD_JUDGE_API_KEY.
 * dsh:   the Harness LLM service (the current session route, or the harness
 *        default model). No separate API key is needed.
 */
import { clip, wait } from './util.js';

export function resolveDshRoute({ session = null, agent = null, defaultModel = null } = {}) {
  let header;
  try { header = session?.requestHeader?.()?.config; } catch { header = null; }
  if (header?.provider && header?.model) return { provider: header.provider, model: header.model };
  try {
    const current = agent?.model?.current?.();
    if (current?.provider && current?.model) return { provider: current.provider, model: current.model };
  } catch { /* ignore */ }
  try {
    const def = defaultModel?.currentSelection?.();
    if (def?.provider && def?.model) return { provider: def.provider, model: def.model };
  } catch { /* ignore */ }
  return null;
}

function authHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  const key = process.env.TOPIC_THREADS_JUDGE_API_KEY || process.env.TOPIC_THREAD_JUDGE_API_KEY;
  if (key) headers.Authorization = `Bearer ${key}`;
  return headers;
}

async function postCompletion(url, body, timeoutMs, signal) {
  const timeout = AbortSignal.timeout(timeoutMs);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
  return fetch(url, { method: 'POST', headers: authHeaders(), body: JSON.stringify(body), signal: combined });
}

/**
 * Call an OpenAI-compatible chat completion endpoint and return the assistant
 * text. Retries one transient failure; a 400 caused by chat_template_kwargs is
 * retried once without that field.
 */
export async function completeLocal(settings, { prompt, system = '', maxTokens = null, timeoutMs = null, signal = null } = {}) {
  const base = String(settings.judgeBaseUrl ?? '').replace(/\/+$/, '');
  if (!base) throw new Error('judge base URL is empty');
  const url = `${base}/chat/completions`;
  const messages = [];
  if (system) messages.push({ role: 'system', content: system });
  messages.push({ role: 'user', content: String(prompt ?? '') });
  let body = {
    model: settings.judgeModel,
    temperature: 0,
    max_tokens: Number(maxTokens ?? settings.judgeMaxTokens) || 600,
    messages,
    stream: false,
    chat_template_kwargs: { enable_thinking: false },
  };
  const ms = Number(timeoutMs ?? settings.judgeTimeoutMs) || 60000;
  let lastError = null;
  let retriedWithoutTemplate = false;
  for (let attempt = 0; attempt < 2; attempt++) {
    if (signal?.aborted) throw new Error('judge call aborted');
    let response;
    try {
      response = await postCompletion(url, body, ms, signal);
    } catch (error) {
      lastError = error;
      if (attempt === 0 && !signal?.aborted) { await wait(500); continue; }
      break;
    }
    if (!response.ok) {
      const text = clip(await response.text().catch(() => ''), 300);
      if (response.status === 400 && !retriedWithoutTemplate && body.chat_template_kwargs) {
        retriedWithoutTemplate = true;
        body = { ...body };
        delete body.chat_template_kwargs;
        continue;
      }
      throw new Error(`judge endpoint HTTP ${response.status}: ${text}`);
    }
    let data;
    try { data = await response.json(); } catch (error) { throw new Error(`judge endpoint returned non-JSON: ${String(error?.message ?? error)}`); }
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || content.trim() === '') {
      throw new Error('judge endpoint returned empty content (is thinking mode still enabled?)');
    }
    return content.trim();
  }
  throw lastError ?? new Error('judge request failed');
}

/** Whether a model advertises an explicit "off" reasoning effort. */
async function reasoningOffSupported(llm, route, signal) {
  try {
    if (typeof llm?.resolveModelInfo !== 'function') return false;
    const info = await llm.resolveModelInfo(route.provider, route.model, signal);
    return Array.isArray(info?.reasoning?.efforts)
      && info.reasoning.efforts.some(effort => effort?.id === 'off');
  } catch {
    return false; // capability lookup is best effort; keep the model default
  }
}

/** Call the harness LLM service and aggregate its stream into text. */
export async function completeDsh(llm, route, { prompt, system = '', maxTokens = null, timeoutMs = null, signal = null, sessionId = null } = {}) {
  if (!llm) throw new Error('DSH LLM service is not available');
  if (!route?.provider || !route?.model) throw new Error('no DSH model route is available for the judge');
  const timeout = AbortSignal.timeout(Number(timeoutMs ?? 120000) || 120000);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
  // A judge only extracts structured JSON. Models that default to a high
  // reasoning effort can spend the whole maxTokens budget on reasoning and
  // return empty text (or truncated JSON). When the route supports "off",
  // use it so the judge token budget is kept for the actual JSON.
  const reasoningOff = await reasoningOffSupported(llm, route, combined);
  let tokens = Number(maxTokens ?? 1200) || 1200;
  const options = {
    provider: route.provider,
    model: route.model,
    system: system || undefined,
    messages: [{ role: 'user', content: [{ type: 'text', text: String(prompt ?? '') }] }],
    maxTokens: tokens,
    temperature: 0,
    signal: combined,
  };
  if (reasoningOff) options.reasoningEffort = 'off';
  if (sessionId) options.sessionId = sessionId;

  for (let attempt = 0; attempt < 2; attempt++) {
    let text = '';
    let reasoning = '';
    let finish = null;
    for await (const chunk of llm.stream(options)) {
      if (chunk?.type === 'text-delta') text += chunk.text ?? '';
      else if (chunk?.type === 'reasoning-delta') reasoning += chunk.text ?? '';
      else if (chunk?.type === 'finish') finish = chunk.reason;
    }
    if (!finish) throw new Error('DSH LLM stream ended without a finish reason');
    if (finish.kind === 'error' || finish.kind === 'aborted') {
      throw new Error(finish.failure?.message || `DSH LLM ${finish.kind}`);
    }
    if (finish.kind === 'tool-calls') throw new Error('judge model unexpectedly requested a tool call');
    if (finish.kind === 'max-tokens') {
      if (attempt === 0) {
        // The first answer was cut off (often during reasoning or mid-JSON).
        // Retry once with a larger budget instead of returning partial text.
        tokens = Math.min(4000, Math.max(tokens * 2, 1200));
        options.maxTokens = tokens;
        continue;
      }
      throw new Error(`DSH LLM output hit maxTokens (${tokens}) before completing`);
    }
    if (text.trim() === '') {
      if (attempt === 0) {
        // Some routes can finish empty (e.g. reasoning-only output). A single
        // larger retry is cheaper and safer than losing the turn's judge.
        tokens = Math.min(4000, Math.max(tokens * 2, 1200));
        options.maxTokens = tokens;
        continue;
      }
      throw new Error(`DSH LLM returned empty text (maxTokens=${tokens}${reasoning ? ', reasoning only' : ''})`);
    }
    return text.trim();
  }
  throw new Error('DSH LLM returned empty text');
}

/**
 * Choose local or DSH based on current settings. The route is used only in DSH
 * mode; callers capture it synchronously at the turn boundary because the
 * background task must not retain the live Session object.
 */
export async function completeWithSettings(settings, {
  llm = null,
  route = null,
  defaultModel = null,
  prompt,
  system = '',
  maxTokens = null,
  timeoutMs = null,
  signal = null,
  sessionId = null,
} = {}) {
  if (settings.judgeMode === 'dsh') {
    const resolved = route ?? resolveDshRoute({ defaultModel });
    return completeDsh(llm, resolved, { prompt, system, maxTokens, timeoutMs, signal, sessionId });
  }
  return completeLocal(settings, { prompt, system, maxTokens, timeoutMs, signal });
}
