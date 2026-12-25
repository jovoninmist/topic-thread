/**
 * Host runtime: owns the SQLite store/settings, observes DSH session events,
 * injects topic cards before steps, and runs background judge/backfill work.
 * Optional DSH services are discovered with ctx.inject so the plugin still
 * loads in a minimal profile.
 */
import { randomUUID } from 'node:crypto';
import { join, resolve } from 'node:path';
import { Store } from '@topic-thread/core/store.js';
import { Settings } from '@topic-thread/core/settings.js';
import { buildContextForStore } from '@topic-thread/core/route.js';
import { buildGraph } from '@topic-thread/core/extract.js';
import { applyJudgeResult, buildJudgePrompt, parseJudgeResult } from '@topic-thread/core/judge.js';
import { transcriptFromDerived } from '@topic-thread/core/transcript.js';
import { completeWithSettings, resolveDshRoute } from '@topic-thread/core/llm.js';
import { PLUGIN_VERSION } from './version.js';
import {
  PRE_FOOTER, PRE_HEADER, clip, dshHome, eventTm, expandHome, isFollowUpText, isGenericLabelText, isSubagentSession, nowTm, textOfContent,
} from '@topic-thread/core/util.js';

function followUpQuery(store, scope, currentText) {
  const msgs = store.loadMessages(scope);
  const recent = msgs.slice(-4);
  const humans = recent.filter(m => m.role === 'human').slice(-2);
  const assistants = recent.filter(m => m.role === 'ai').slice(-1);
  const parts = [];
  for (const m of humans) parts.push(clip(m.text, 600));
  for (const m of assistants) parts.push(clip(m.text, 800));
  if (currentText) parts.push(clip(currentText, 200));
  return parts.join('\n').trim();
}

function lastTwo(messages) {
  let ui = -1;
  let ai = -1;
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    if (ai < 0 && m?.role === 'assistant') {
      const t = textOfContent(m.content).trim();
      if (t) ai = i;
    }
    if (ui < 0 && m?.role === 'user' && m?.source?.kind === 'user') {
      const t = textOfContent(m.content).trim();
      if (t) ui = i;
    }
    if (ui >= 0 && ai >= 0) break;
  }
  if (ui < 0 || ai < 0 || ai < ui) return { users: [], assistant: null };
  const um = messages[ui];
  const am = messages[ai];
  return {
    users: [{ text: textOfContent(um.content).trim(), id: um.id ?? null, time: null }],
    assistant: { text: textOfContent(am.content).trim(), id: am.id ?? null, time: null },
  };
}

export function createRuntime(ctx, config = {}) {
  const configObj = config && typeof config === 'object' ? config : {};
  const rawDb = process.env.TOPIC_THREADS_DB_PATH || process.env.TOPIC_THREADS_DB || configObj.dbPath
    || join(dshHome(), 'storages', 'topic-threads', 'graph.db');
  const dbPath = rawDb === ':memory:' ? ':memory:' : resolve(expandHome(rawDb));
  const store = new Store(dbPath);
  const seed = configObj.settings && typeof configObj.settings === 'object'
    ? { ...configObj, ...configObj.settings }
    : configObj;
  const settings = new Settings(store, seed);
  store.setMeta('plugin_version', PLUGIN_VERSION);
  store.resetStaleJudges();

  const logger = ctx.logger ?? console;
  const logWarn = (message) => { try { logger.warn(`[topic-threads] ${message}`); } catch { /* ignore */ } };
  const logError = (message) => { try { logger.error(`[topic-threads] ${message}`); } catch { /* ignore */ } };

  const refs = { llm: null, defaultModel: null, sessionQuery: null };
  const agents = new Map();
  const turns = new Map();
  const queues = new Map();
  const backfilling = new Set();
  const handled = new Set();
  const abort = new AbortController();
  let disposed = false;

  const scopeFor = (sessionId) => `dsh:${sessionId}`;

  const markHandled = (key) => {
    handled.add(key);
    if (handled.size > 4000) {
      const first = handled.values().next().value;
      if (first !== undefined) handled.delete(first);
    }
  };

  function resolveRoute({ session = null, agent = null } = {}) {
    return resolveDshRoute({ session, agent, defaultModel: refs.defaultModel });
  }

  async function complete({ prompt, system = '', maxTokens = null, timeoutMs = null, signal = null, route = null, sessionId = null, session = null, agent = null } = {}) {
    const s = settings.get();
    return completeWithSettings(s, {
      llm: refs.llm,
      route: route ?? resolveRoute({ session, agent }),
      defaultModel: refs.defaultModel,
      prompt,
      system,
      maxTokens,
      timeoutMs,
      signal: signal ?? abort.signal,
      sessionId,
    });
  }

  function enqueue(sessionId, fn) {
    const prev = queues.get(sessionId) ?? Promise.resolve();
    let next;
    next = prev.catch(() => {}).then(async () => {
      if (disposed) return;
      await fn();
    }).catch((error) => {
      logWarn(`background task failed (${sessionId}): ${String(error?.message ?? error)}`);
    }).finally(() => {
      if (queues.get(sessionId) === next) queues.delete(sessionId);
    });
    queues.set(sessionId, next);
    return next;
  }

  async function judgeTurn({ sessionId, turn, scope, users, assistant, route }) {
    const s = settings.get();
    const model = s.judgeMode === 'dsh'
      ? `${route?.provider ?? '?'}/${route?.model ?? '?'}`
      : `${s.judgeModel} @ ${s.judgeBaseUrl}`;
    try {
      if (!s.autoUpdate) {
        store.finishTurn(sessionId, turn, 'skipped', 'autoUpdate is off', model);
        return;
      }
      const msgs = users.map(u => ({
        role: 'human',
        text: clip(u.text, 4000),
        tm: eventTm(u.time),
        src_id: u.id ?? null,
        turn,
        created_at: u.time ?? Date.now(),
      })).concat([{
        role: 'ai',
        text: clip(assistant.text, 4000),
        tm: eventTm(assistant.time),
        src_id: assistant.id ?? null,
        turn,
        created_at: assistant.time ?? Date.now(),
      }]);
      const idxs = store.appendMessages(scope, msgs);
      const userIndices = idxs.slice(0, users.length);
      const assistantIndex = idxs[idxs.length - 1];
      const topics = store.loadGraph(scope).nodes.filter(n => n.type === 'topic');
      const prompt = buildJudgePrompt({
        userText: users.map(u => u.text).join('\n\n'),
        assistantText: assistant.text,
        topics,
      });
      const text = await completeWithSettings(s, {
        llm: refs.llm,
        route,
        defaultModel: refs.defaultModel,
        prompt,
        maxTokens: s.judgeMaxTokens,
        timeoutMs: s.judgeTimeoutMs,
        signal: abort.signal,
        sessionId,
      });
      const result = parseJudgeResult(text);
      if (!result) throw new Error('judge returned no valid JSON object');
      const applied = applyJudgeResult(store, scope, result, {
        userIndices,
        assistantIndex,
        tm: eventTm(assistant.time),
        now: Date.now(),
      });
      if (!applied.skipped) {
        const currentLabel = store.getMeta(`label:${scope}`) ?? '';
        const firstUser = clip(users.map(u => u.text).join(' '), 80);
        if (!currentLabel || currentLabel === firstUser || isGenericLabelText(currentLabel)) {
          const graph = store.loadGraph(scope);
          const topic = graph.nodes.find(n => n.id === applied.topic_id) ?? graph.nodes.find(n => n.type === 'topic');
          if (topic?.label) store.setMeta(`label:${scope}`, clip(topic.label, 120));
        }
      }
      store.finishTurn(sessionId, turn, 'done', applied.skipped ? `skipped: ${applied.reason ?? 'skip'}` : null, model);
    } catch (error) {
      if (disposed) return;
      store.finishTurn(sessionId, turn, 'failed', String(error?.message ?? error).slice(0, 500), model);
      logWarn(`judge failed for ${sessionId} turn ${turn}: ${String(error?.message ?? error)}`);
    }
  }

  function startBackfill({ sessionId, scope, transcript, replace = false, route = null } = {}) {
    if (backfilling.has(scope)) return { started: false, reason: 'this conversation is already being rebuilt' };
    if (!transcript?.messages?.length) return { started: false, reason: 'no conversation messages to rebuild from' };
    const chunks = Math.ceil(transcript.messages.length / 40);
    backfilling.add(scope);
    store.setBackfillStatus(scope, {
      status: 'running',
      startedAt: Date.now(),
      messages: transcript.messages.length,
      chunks,
      progress: 0,
      failedChunks: 0,
      replace: Boolean(replace),
    });
    enqueue(sessionId, async () => {
      try {
        const s = settings.get();
        const graph = await buildGraph(transcript.messages, (prompt, opts) => completeWithSettings(s, {
          llm: refs.llm,
          route,
          defaultModel: refs.defaultModel,
          prompt,
          maxTokens: opts.maxTokens,
          timeoutMs: Math.max(Number(s.judgeTimeoutMs) || 60000, 180000),
          signal: abort.signal,
          sessionId,
        }), {
          onProgress: (p) => {
            store.setBackfillStatus(scope, {
              status: 'running',
              startedAt: Date.now(),
              messages: transcript.messages.length,
              chunks: p.chunks,
              progress: p.chunk,
              failedChunks: p.failedChunks,
              nodes: p.nodes,
              edges: p.edges,
              replace: Boolean(replace),
            });
          },
        });
        if (disposed) return;
        if (!graph.nodes.length) {
          store.setBackfillStatus(scope, {
            status: 'failed',
            finishedAt: Date.now(),
            messages: transcript.messages.length,
            chunks: graph.chunks,
            failedChunks: graph.failedChunks,
            error: graph.lastError || 'extraction produced no nodes; existing memory kept',
          });
          return;
        }
        const label = transcript.title || transcript.messages.find(m => m.role === 'human')?.text || scope;
        const written = store.replaceScope(scope, graph, transcript.messages, { label });
        if (transcript.lastTurn > 0) store.setMeta(`backfill_max_turn:${scope}`, transcript.lastTurn);
        store.setBackfillStatus(scope, {
          status: 'done',
          finishedAt: Date.now(),
          messages: transcript.messages.length,
          chunks: graph.chunks,
          failedChunks: graph.failedChunks,
          ...written,
        });
      } catch (error) {
        logWarn(`backfill failed for ${scope}: ${String(error?.message ?? error)}`);
        store.setBackfillStatus(scope, {
          status: 'failed',
          finishedAt: Date.now(),
          messages: transcript.messages.length,
          chunks,
          error: String(error?.message ?? error).slice(0, 500),
          existingKept: true,
        });
      } finally {
        backfilling.delete(scope);
      }
    });
    return { started: true, messages: transcript.messages.length, chunks };
  }

  // ---- optional services -------------------------------------------------

  ctx.inject(['llm'], (sctx) => {
    refs.llm = sctx.llm ?? sctx.get('llm') ?? null;
    sctx.effect(() => () => { refs.llm = null; }, 'topic-threads: llm service');
  });
  ctx.inject(['agentDefaultModel'], (sctx) => {
    refs.defaultModel = sctx.agentDefaultModel ?? sctx.get('agentDefaultModel') ?? null;
    sctx.effect(() => () => { refs.defaultModel = null; }, 'topic-threads: default model');
  });
  ctx.inject(['sessionQuery'], (sctx) => {
    refs.sessionQuery = sctx.sessionQuery ?? sctx.get('sessionQuery') ?? null;
    sctx.effect(() => () => { refs.sessionQuery = null; }, 'topic-threads: session query');
  });

  // ---- lifecycle ---------------------------------------------------------

  ctx.effect(() => () => {
    disposed = true;
    try { abort.abort(); } catch { /* ignore */ }
    try { store.close(); } catch { /* ignore */ }
  }, 'topic-threads: lifecycle');

  // ---- agent/session observation ----------------------------------------

  ctx.on('agent/created', ({ agent }) => {
    try { if (agent?.session?.id) agents.set(agent.session.id, agent); } catch (error) { logWarn(`agent/created: ${String(error?.message ?? error)}`); }
  });
  ctx.on('agent/disposed', ({ agent }) => {
    try { if (agent?.session?.id) agents.delete(agent.session.id); } catch { /* ignore */ }
  });
  ctx.on('session/disposed', (session) => {
    try {
      if (session?.id) {
        agents.delete(session.id);
        turns.delete(session.id);
      }
    } catch { /* ignore */ }
  });

  // ---- per-turn context injection ---------------------------------------

  ctx.on('agent/pre-step', async (payload, next) => {
    const settingsNow = settings.get();
    let card = null;
    try {
      if (!settingsNow.autoInject) return next();
      const agent = payload?.agent;
      const session = agent?.session;
      if (!session?.id) return next();
      if (!settingsNow.includeSubagents && isSubagentSession(session)) return next();
      const human = [...(payload?.messages ?? [])].reverse().find(m => m?.source?.kind === 'user');
      if (!human) return next();
      const text = textOfContent(human.content).trim();
      if (text.length < 2 || text.startsWith('/') || text.startsWith('!')) return next();
      const key = `${session.id}:${human.id ?? payload.turn ?? text.slice(0, 40)}`;
      if (handled.has(key)) return next();
      const scope = scopeFor(session.id);
      if (!store.loadGraph(scope).nodes.length && !store.loadMessages(scope).length) return next();
      const options = {
        k: settingsNow.maxCards,
        budget: settingsNow.maxInjectChars,
        supplement: 3,
        fallbackToMessages: settingsNow.fallbackToMessages,
      };
      let route = buildContextForStore(store, scope, text, options);
      if (isFollowUpText(text)) {
        const previous = followUpQuery(store, scope, text);
        if (previous) {
          const follow = buildContextForStore(store, scope, previous, options);
          if (follow.topics.length > 0 || (!route.context && follow.context)) route = follow;
        }
      }
      if (!route.context) return next();
      card = {
        key,
        text: `${PRE_HEADER}\n${route.context}\n${PRE_FOOTER}`,
      };
    } catch (error) {
      logWarn(`pre-step lookup failed: ${String(error?.message ?? error)}`);
      return next();
    }
    const decision = await next();
    if (!card || decision?.kind !== 'enter' || !Array.isArray(decision.messages)) return decision;
    markHandled(card.key);
    return {
      ...decision,
      messages: [
        ...decision.messages,
        {
          id: randomUUID(),
          role: 'user',
          content: [{ type: 'text', text: card.text }],
          source: { kind: 'plugin:dsh-topic-threads', form: 'notice', summary: '历史话题卡' },
        },
      ],
    };
  });

  // ---- post-turn message capture / judge --------------------------------

  function handleTurnEnd(session, event) {
    const sid = session?.id;
    if (!sid) return;
    const st = turns.get(sid) ?? null;
    turns.delete(sid);
    const turn = Number(event?.data?.turn ?? st?.turn ?? 0);
    const reason = event?.data?.reason?.kind;
    if (reason !== 'completed' && reason !== 'max-tokens') return;
    if (isSubagentSession(session) && !settings.get().includeSubagents) return;
    if (st?.sawTurn && st.users.length === 0) return;
    let users = st?.users ?? [];
    let assistant = st?.assistant ?? null;
    if (users.length === 0 || !assistant) {
      let fallback = { users: [], assistant: null };
      try { fallback = lastTwo(session.deriveMessages?.() ?? []); } catch { /* ignore */ }
      if (users.length === 0) users = fallback.users;
      if (!assistant) assistant = fallback.assistant;
    }
    if (users.length === 0 || !assistant) return;
    const s = settings.get();
    if (!s.autoUpdate) return;
    const scope = scopeFor(sid);
    const maxTurn = Number(store.getMeta(`backfill_max_turn:${scope}`) ?? 0);
    if (turn <= maxTurn) return;
    let claimed = false;
    try { claimed = store.claimTurn(sid, turn); } catch (error) {
      logWarn(`could not claim turn ${turn}: ${String(error?.message ?? error)}`);
      return;
    }
    if (!claimed) return;
    const route = resolveRoute({ session, agent: agents.get(sid) });
    const copiedUsers = users.map(u => ({ text: u.text, id: u.id ?? null, time: u.time ?? null }));
    const copiedAssistant = { text: assistant.text, id: assistant.id ?? null, time: assistant.time ?? null };
    enqueue(sid, () => judgeTurn({
      sessionId: sid,
      turn,
      scope,
      users: copiedUsers,
      assistant: copiedAssistant,
      route,
    }));
  }

  ctx.on('session/event', (session, event) => {
    try {
      const sid = session?.id;
      if (!sid || !event) return;
      switch (event.type) {
        case 'session/title': {
          const title = clip(String(event.data?.title ?? '').trim(), 120);
          if (title) store.setMeta(`label:${scopeFor(sid)}`, title);
          break;
        }
        case 'turn/start': {
          turns.set(sid, { turn: Number(event.data?.turn ?? 0), users: [], assistant: null, sawTurn: true, reason: null });
          break;
        }
        case 'user/message': {
          if (event.data?.source?.kind !== 'user') break;
          const text = textOfContent(event.data?.content).trim();
          if (!text) break;
          let st = turns.get(sid);
          if (!st) {
            st = { turn: null, users: [], assistant: null, sawTurn: false, reason: null };
            turns.set(sid, st);
          }
          st.users.push({ text: clip(text, 4000), id: event.data?.id ?? null, time: event.time ?? null });
          if (!store.getMeta(`label:${scopeFor(sid)}`) && !isFollowUpText(text)) store.setMeta(`label:${scopeFor(sid)}`, clip(text.replace(/\s+/g, ' '), 80));
          break;
        }
        case 'assistant/message': {
          const text = textOfContent(event.data?.message?.content).trim();
          if (!text) break;
          let st = turns.get(sid);
          if (!st) {
            st = { turn: null, users: [], assistant: null, sawTurn: false, reason: null };
            turns.set(sid, st);
          }
          st.assistant = { text: clip(text, 4000), id: event.data?.message?.id ?? null, time: event.time ?? null };
          if (Number.isFinite(Number(event.data?.turn))) st.turn = Number(event.data.turn);
          break;
        }
        case 'turn/end': {
          handleTurnEnd(session, event);
          break;
        }
        default:
          break;
      }
    } catch (error) {
      logWarn(`session/event ${event?.type ?? '?'} failed: ${String(error?.message ?? error)}`);
    }
  });

  // ---- backfill transcript capture for commands --------------------------

  async function transcriptForSession(session) {
    if (!session?.id) throw new Error('no active session');
    if (refs.sessionQuery?.readSession) {
      const snapshot = await refs.sessionQuery.readSession(session.id);
      return transcriptFromSessionEvents(snapshot?.events ?? []);
    }
    return transcriptFromDerived(session.deriveMessages?.() ?? []);
  }

  const runtime = {
    ctx,
    store,
    settings,
    dbPath,
    version: PLUGIN_VERSION,
    refs,
    agents,
    abort,
    scopeFor,
    resolveRoute,
    complete,
    enqueue,
    startBackfill,
    transcriptForSession,
    isBackfilling: (scope) => backfilling.has(scope),
    isDisposed: () => disposed,
    logWarn,
    logError,
  };
  return runtime;
}
