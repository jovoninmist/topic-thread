/**
 * Human-facing slash commands: query, stats, backfill, old-DB import, settings,
 * and reset. Commands do not enter model history; they are the manual control
 * surface when the user does not want to use the panel.
 */
import { buildContextForStore } from '@topic-thread/core/route.js';
import { expandHome } from '@topic-thread/core/util.js';

function tokenize(input) {
  const out = [];
  let cur = '';
  let quote = null;
  for (const ch of String(input ?? '')) {
    if (quote) {
      if (ch === quote) quote = null;
      else cur += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (cur !== '') { out.push(cur); cur = ''; }
    } else {
      cur += ch;
    }
  }
  if (cur !== '') out.push(cur);
  return out;
}

function scopeOf(runtime, invocation) {
  const sid = invocation?.agent?.session?.id;
  if (!sid) throw new Error('no active conversation');
  return { sid, scope: runtime.scopeFor(sid) };
}

function formatSettings(settings) {
  return Object.entries(settings).map(([k, v]) => `${k}=${v}`).join('\n');
}

function parseBoolean(value) {
  const s = String(value).toLowerCase();
  if (['true', 'on', '1', 'yes'].includes(s)) return true;
  if (['false', 'off', '0', 'no'].includes(s)) return false;
  throw new Error('expected true/false, on/off, or 1/0');
}

function formatBackfill(status) {
  if (!status) return '尚未运行回填。';
  const bits = [`状态=${status.status}`];
  if (status.messages !== undefined) bits.push(`消息=${status.messages}`);
  if (status.chunks !== undefined) bits.push(`分块=${status.progress ?? 0}/${status.chunks}`);
  if (status.failedChunks) bits.push(`失败块=${status.failedChunks}`);
  if (status.nodes !== undefined) bits.push(`节点=${status.nodes}`);
  if (status.error) bits.push(`错误=${status.error}`);
  return bits.join(' · ');
}

export function registerCommands(runtime) {
  const { ctx, store, settings } = runtime;

  const definitions = [
    {
      name: 'topic',
      description: '话题记忆：/topic <问题> 查看会注入的历史话题卡；不带参数显示当前会话概览。',
      input: { hint: '<问题>' },
      async handler(invocation) {
        try {
          const { scope } = scopeOf(runtime, invocation);
          const query = String(invocation.rawInput ?? '').trim();
          const s = settings.get();
          if (query !== '') {
            const routed = buildContextForStore(store, scope, query, {
              k: s.maxCards,
              budget: s.maxInjectChars,
              supplement: 3,
              fallbackToMessages: s.fallbackToMessages,
            });
            return { kind: 'success', text: routed.context || '没有找到相关话题或原文。' };
          }
          const st = store.stats(scope);
          const topics = store.loadGraph(scope).nodes.filter(n => n.type === 'topic').slice(0, 8);
          const lines = [
            `话题记忆：${st.nodes} 节点 / ${st.edges} 边 / ${st.messages ?? 0} 消息（共 ${st.scopes?.length ?? 0} 个范围）`,
            '用法：/topic <问题> · /topic-stats · /topic-backfill [--replace] · /topic-import <db> [--scope S] [--replace] · /topic-config [key value] · /topic-reset --yes',
          ];
          if (topics.length) lines.push('话题：' + topics.map(t => `${t.id} ${t.label}`).join('；'));
          return { kind: 'success', text: lines.join('\n') };
        } catch (error) {
          return { kind: 'error', text: String(error?.message ?? error) };
        }
      },
    },
    {
      name: 'topic-stats',
      description: '话题记忆统计：当前会话的节点/边/消息、回填进度与最近一次判官错误。',
      async handler(invocation) {
        try {
          const { scope } = scopeOf(runtime, invocation);
          const st = store.stats(scope);
          const lines = [
            `scope: ${st.scope}`,
            `nodes: ${st.nodes}  edges: ${st.edges}  messages: ${st.messages ?? 0}  scopes: ${st.scopes?.length ?? 0}`,
            `by_type: ${JSON.stringify(st.by_type ?? {})}`,
            `backfill: ${formatBackfill(store.getBackfillStatus(scope))}`,
          ];
          const lastError = store.lastJudgeError(scope);
          if (lastError) lines.push(`last_judge_error: turn ${lastError.turn}: ${lastError.error}`);
          return { kind: 'success', text: lines.join('\n') };
        } catch (error) {
          return { kind: 'error', text: String(error?.message ?? error) };
        }
      },
    },
    {
      name: 'topic-backfill',
      description: '从当前 DSH 会话的完整历史回填话题图（调用判官模型，可能耗时）；已有记忆需加 --replace。',
      input: { hint: '[--replace]' },
      async handler(invocation) {
        try {
          const { sid, scope } = scopeOf(runtime, invocation);
          const args = tokenize(invocation.rawInput);
          const replace = args.includes('--replace');
          if (runtime.isBackfilling(scope)) return { kind: 'error', text: '该会话正在回填，请稍后再试。' };
          const st = store.stats(scope);
          if ((st.nodes > 0 || (st.messages ?? 0) > 0) && !replace) {
            return { kind: 'error', text: `当前会话已有记忆（${st.nodes} 节点 / ${st.messages ?? 0} 消息）；如要重建请用 /topic-backfill --replace。` };
          }
          const transcript = await runtime.transcriptForSession(invocation.agent.session);
          if (!transcript.messages.length) return { kind: 'error', text: '这个会话还没有可回填的完整对话。' };
          const route = runtime.resolveRoute({ session: invocation.agent.session, agent: invocation.agent });
          const started = runtime.startBackfill({ sessionId: sid, scope, transcript, replace, route });
          if (!started.started) return { kind: 'error', text: `没有开始回填：${started.reason ?? 'unknown'}` };
          return {
            kind: 'success',
            text: `已开始回填：${started.messages} 条消息、约 ${started.chunks} 块。进度可用 /topic-stats 查看。`,
          };
        } catch (error) {
          return { kind: 'error', text: String(error?.message ?? error) };
        }
      },
    },
    {
      name: 'topic-import',
      description: '把旧版 topic-threads 的 .topic.db 中一个 scope 导入当前会话（不调用模型）；目标已有记忆时需加 --replace。',
      input: { hint: '<dbPath> [--scope <name>] [--replace]' },
      async handler(invocation) {
        try {
          const { scope } = scopeOf(runtime, invocation);
          const args = tokenize(invocation.rawInput);
          if (args.length === 0) return { kind: 'error', text: '用法：/topic-import <dbPath> [--scope <name>] [--replace]' };
          const path = expandHome(args[0]);
          let sourceScope = '';
          let replace = false;
          for (let i = 1; i < args.length; i++) {
            if (args[i] === '--replace') replace = true;
            else if (args[i] === '--scope') { sourceScope = args[++i] ?? ''; }
            else return { kind: 'error', text: `未知参数：${args[i]}` };
          }
          if (runtime.isBackfilling(scope)) return { kind: 'error', text: '该会话正在回填，导入已取消。' };
          const result = store.importScopeFromExternalDb(path, sourceScope, scope, { replace });
          return {
            kind: 'success',
            text: `已导入旧库 scope「${result.source_scope}」→ 当前会话：${result.nodes} 节点 / ${result.edges} 边 / ${result.messages} 消息。`,
          };
        } catch (error) {
          return { kind: 'error', text: String(error?.message ?? error) };
        }
      },
    },
    {
      name: 'topic-config',
      description: '查看或修改话题记忆设置（自动注入/自动更新/判官等）；修改立即生效。',
      input: { hint: '[key value]' },
      async handler(invocation) {
        try {
          const args = tokenize(invocation.rawInput);
          if (args.length === 0) return { kind: 'success', text: formatSettings(settings.get()) };
          if (args.length === 1) {
            const current = settings.get();
            if (!(args[0] in current)) return { kind: 'error', text: `未知设置：${args[0]}` };
            return { kind: 'success', text: `${args[0]}=${current[args[0]]}` };
          }
          if (args.length !== 2) return { kind: 'error', text: '用法：/topic-config [key value]' };
          const [key, raw] = args;
          const current = settings.get();
          if (!(key in current)) return { kind: 'error', text: `未知设置：${key}` };
          let value = raw;
          if (typeof current[key] === 'boolean') value = parseBoolean(raw);
          else if (typeof current[key] === 'number') {
            const n = Number(raw);
            if (!Number.isFinite(n)) throw new Error(`${key} 需要数字`);
            value = n;
          }
          const next = settings.update({ [key]: value });
          return { kind: 'success', text: `已更新 ${key}=${next[key]}\n${formatSettings(next)}` };
        } catch (error) {
          return { kind: 'error', text: String(error?.message ?? error) };
        }
      },
    },
    {
      name: 'topic-reset',
      description: '清空当前会话的话题记忆（不可恢复）；必须带 --yes。不会删除其他会话。',
      input: { hint: '--yes' },
      async handler(invocation) {
        try {
          const { sid, scope } = scopeOf(runtime, invocation);
          if (!tokenize(invocation.rawInput).includes('--yes')) {
            return { kind: 'error', text: '这会删除当前会话的话题图与消息副本，不可恢复。确认请用 /topic-reset --yes。' };
          }
          if (runtime.isBackfilling(scope)) return { kind: 'error', text: '该会话正在回填，已取消清空。' };
          store.deleteScope(scope, sid);
          return { kind: 'success', text: '已清空当前会话的话题记忆。' };
        } catch (error) {
          return { kind: 'error', text: String(error?.message ?? error) };
        }
      },
    },
  ];

  ctx.inject(['commands'], (sctx) => {
    sctx.effect(() => {
      const disposers = [];
      for (const definition of definitions) {
        try { disposers.push(sctx.commands.register(definition)); } catch (error) {
          runtime.logWarn(`command ${definition.name} registration failed: ${String(error?.message ?? error)}`);
        }
      }
      return () => { for (const dispose of disposers) { try { dispose(); } catch { /* ignore */ } } };
    }, 'topic-threads: commands');
  });
}

export { tokenize };
