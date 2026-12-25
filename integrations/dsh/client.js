window.__ModuleLoader__.load({
  id: 'dsh-topic-threads',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'topicThreads';

    const zh = {
      nav: '话题记忆',
      title: '话题记忆',
      subtitle: '本地会话记忆 · 检索不联网',
      graph: '节点图',
      timeline: '时间线',
      search: '搜索',
      settings: '设置',
      refresh: '刷新',
      scopeSelect: '选择一个会话',
      loading: '加载中…',
      empty: '还没有话题记忆。开始对话后会自动建图；已有长会话可用 /topic-backfill 回填。',
      noGraph: '这个会话还没有话题节点。',
      counts: '{nodes} 节点 · {edges} 边 · {messages} 消息',
      nodes: '节点',
      edges: '边',
      noSelection: '在节点图、时间线或搜索里点一个节点。',
      details: '详情',
      summary: '摘要',
      detail: '详情',
      history: '历史',
      related: '关联',
      evidence: '原文证据',
      noEvidence: '这个节点没有关联的原文消息。',
      typeTopic: '话题',
      typeEvent: '事件',
      typeFact: '事实',
      typeDecision: '决定',
      searchPlaceholder: '搜索标题、摘要、详情…',
      searchButton: '搜索',
      noSearchResults: '没有匹配。',
      timelineEmpty: '没有带日期的事件/事实/决定。',
      settingsTitle: '话题记忆设置',
      autoInject: '每轮自动注入话题卡',
      autoUpdate: '每轮结束后自动更新图',
      maxCards: '每轮话题卡数量',
      maxInjectChars: '注入字符上限',
      fallback: '未命中话题时回退原文',
      includeSubagents: '包含子代理会话',
      judgeMode: '判官模型',
      judgeLocal: '本地 OpenAI 兼容端点',
      judgeDsh: '跟随 DSH 当前模型',
      judgeBaseUrl: '端点 Base URL',
      judgeModel: '模型 ID',
      judgeTimeoutMs: '判官超时（毫秒）',
      judgeMaxTokens: '判官最大输出 tokens',
      save: '保存',
      saving: '保存中…',
      saved: '已保存',
      test: '测试判官',
      testing: '测试中…',
      testOk: '判官可用（{ms} ms）',
      testFail: '判官失败：{error}',
      testNeedsSave: '测试使用已保存的设置，请先保存。',
      saveFailed: '保存失败：{error}',
      readOnlyDb: '数据库路径',
      version: '版本',
      scopes: '会话范围',
      truncated: '图较大，当前显示 {n} 个节点；完整列表请用时间线/搜索。',
      backfillRunning: '回填中：{progress}/{chunks} 块',
      backfillFailed: '最近一次回填失败：{error}',
      lastJudgeError: '最近判官错误（第 {turn} 轮）：{error}',
      settingsSummary: '话题记忆：自动注入 {inject}，自动更新 {update}',
      summaryShort: '本地话题记忆与自动注入',
      summaryOn: '开',
      summaryOff: '关',
      roleUser: '用户',
      roleAssistant: '助手',
      graphHint: '点击节点查看详情；拖动节点可调整位置。',
      backfillHint: '从本会话重建话题图：/topic-backfill [--replace]',
      importHint: '导入旧版 .topic.db：/topic-import <路径> [--scope S] [--replace]',
    };

    const en = {
      nav: 'Topic threads',
      title: 'Topic threads',
      subtitle: 'Local conversation memory · no network search',
      graph: 'Graph',
      timeline: 'Timeline',
      search: 'Search',
      settings: 'Settings',
      refresh: 'Refresh',
      scopeSelect: 'Select a conversation',
      loading: 'Loading…',
      empty: 'No topic memory yet. Start a conversation and the graph grows automatically; for an existing long conversation run /topic-backfill.',
      noGraph: 'This conversation has no topic nodes yet.',
      counts: '{nodes} nodes · {edges} edges · {messages} messages',
      nodes: 'nodes',
      edges: 'edges',
      noSelection: 'Select a node in the graph, timeline, or search.',
      details: 'Details',
      summary: 'Summary',
      detail: 'Detail',
      history: 'History',
      related: 'Related',
      evidence: 'Original messages',
      noEvidence: 'No original messages are linked to this node.',
      typeTopic: 'Topic',
      typeEvent: 'Event',
      typeFact: 'Fact',
      typeDecision: 'Decision',
      searchPlaceholder: 'Search labels, summaries, details…',
      searchButton: 'Search',
      noSearchResults: 'No matches.',
      timelineEmpty: 'No dated events, facts, or decisions.',
      settingsTitle: 'Topic memory settings',
      autoInject: 'Inject topic cards before each turn',
      autoUpdate: 'Update the graph after each turn',
      maxCards: 'Cards per turn',
      maxInjectChars: 'Max injected characters',
      fallback: 'Fall back to raw messages',
      includeSubagents: 'Include subagent conversations',
      judgeMode: 'Judge model',
      judgeLocal: 'Local OpenAI-compatible endpoint',
      judgeDsh: 'Current DSH model',
      judgeBaseUrl: 'Endpoint base URL',
      judgeModel: 'Model id',
      judgeTimeoutMs: 'Judge timeout (ms)',
      judgeMaxTokens: 'Judge max output tokens',
      save: 'Save',
      saving: 'Saving…',
      saved: 'Saved',
      test: 'Test judge',
      testing: 'Testing…',
      testOk: 'Judge reachable ({ms} ms)',
      testFail: 'Judge failed: {error}',
      testNeedsSave: 'Tests use saved settings; save first.',
      saveFailed: 'Save failed: {error}',
      readOnlyDb: 'Database path',
      version: 'Version',
      scopes: 'Conversation scopes',
      truncated: 'The graph is large; showing {n} nodes. Use Timeline or Search for the full list.',
      backfillRunning: 'Backfill running: {progress}/{chunks} chunks',
      backfillFailed: 'Last backfill failed: {error}',
      lastJudgeError: 'Last judge error (turn {turn}): {error}',
      settingsSummary: 'Topic memory: auto-inject {inject}, auto-update {update}',
      summaryShort: 'Local topic memory and automatic injection',
      summaryOn: 'on',
      summaryOff: 'off',
      roleUser: 'user',
      roleAssistant: 'assistant',
      graphHint: 'Click a node to inspect it; drag a node to move it.',
      backfillHint: 'Rebuild this conversation: /topic-backfill [--replace]',
      importHint: 'Import an old .topic.db: /topic-import <path> [--scope S] [--replace]',
    };

    function tr(t, key, vars) {
      let out = typeof t === 'function' ? t(key, vars) : key;
      if (typeof out !== 'string') out = String(out ?? key);
      if (vars) {
        for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
      }
      return out;
    }

    function typeLabel(t, type) {
      const key = type === 'event' ? 'typeEvent' : type === 'fact' ? 'typeFact' : type === 'decision' ? 'typeDecision' : 'typeTopic';
      return tr(t, key);
    }

    const CSS = `
.tt-root { height:100%; min-height:0; display:flex; flex-direction:column; background:var(--dsw-alias-bg-base,#0b141b); color:var(--dsw-alias-label-primary,#e6f2f7); font-size:13px; line-height:1.5; }
.tt-root * { box-sizing:border-box; }
.tt-header { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; padding:14px 20px 10px; border-bottom:1px solid var(--dsw-alias-border-l2,#1c3a46); }
.tt-title { font-size:18px; font-weight:600; letter-spacing:.2px; }
.tt-sub { margin-top:3px; font-size:11px; color:var(--dsw-alias-label-tertiary,#7fa4b3); }
.tt-controls { display:flex; align-items:center; gap:8px; flex-wrap:wrap; justify-content:flex-end; }
.tt-select, .tt-input { background:var(--dsw-alias-bg-layer-2,#10202b); color:var(--dsw-alias-label-primary,#e6f2f7); border:1px solid var(--dsw-alias-border-l2,#1c3a46); border-radius:7px; padding:5px 8px; font-size:12px; outline:none; }
.tt-input:focus, .tt-select:focus { border-color:var(--dsw-alias-brand-primary,#4c8dff); }
.tt-select { max-width:240px; }
.tt-btn { background:var(--dsw-alias-bg-layer-2,#10202b); color:var(--dsw-alias-label-primary,#e6f2f7); border:1px solid var(--dsw-alias-border-l2,#1c3a46); border-radius:7px; padding:5px 10px; font-size:12px; cursor:pointer; }
.tt-btn:hover { background:var(--dsw-alias-interactive-bg-hover,#17303e); }
.tt-btn-primary { background:var(--dsw-alias-brand-primary,#2f6fed); border-color:var(--dsw-alias-brand-primary,#2f6fed); color:#fff; }
.tt-btn-primary:hover { background:var(--dsw-alias-brand-primary,#3b7bf5); }
.tt-btn:disabled { opacity:.5; cursor:default; }
.tt-tabs { display:flex; align-items:center; gap:4px; padding:8px 20px 0; border-bottom:1px solid var(--dsw-alias-border-l2,#1c3a46); }
.tt-tab { background:transparent; color:var(--dsw-alias-label-secondary,#a9c1cd); border:0; border-bottom:2px solid transparent; padding:6px 10px 7px; font-size:12px; cursor:pointer; }
.tt-tab.tt-on { color:var(--dsw-alias-label-primary,#e6f2f7); border-bottom-color:var(--dsw-alias-brand-primary,#4c8dff); }
.tt-status { min-height:0; padding:0 20px; font-size:11px; color:var(--dsw-alias-label-tertiary,#7fa4b3); display:flex; flex-direction:column; gap:2px; }
.tt-status:empty { display:none; }
.tt-body { flex:1; min-height:0; display:flex; }
.tt-graph-layout { flex:1; min-height:0; display:flex; }
.tt-graph-wrap { flex:1; min-width:0; min-height:0; position:relative; display:flex; flex-direction:column; background:var(--dsw-alias-bg-layer-1,#0c1c28); }
.tt-graph { flex:1; min-height:0; position:relative; }
.tt-graph canvas { display:block; width:100%; height:100%; }
.tt-graph-hint { position:absolute; left:12px; top:10px; font-size:11px; color:var(--dsw-alias-label-tertiary,#7fa4b3); pointer-events:none; }
.tt-legend { position:absolute; left:12px; bottom:10px; display:flex; gap:10px; align-items:center; padding:6px 10px; border:1px solid var(--dsw-alias-border-l2,#1c3a46); border-radius:8px; background:var(--dsw-alias-bg-overlay,rgba(6,16,24,.72)); font-size:11px; color:var(--dsw-alias-label-secondary,#a9c1cd); pointer-events:none; }
.tt-legend i { display:inline-block; width:9px; height:9px; border-radius:50%; margin-right:4px; vertical-align:-1px; }
.tt-details { width:340px; max-width:44%; border-left:1px solid var(--dsw-alias-border-l2,#1c3a46); background:var(--dsw-alias-bg-layer-1,#0c1c28); padding:14px 16px; overflow:auto; }
.tt-node-head { display:flex; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:8px; }
.tt-node-label { margin:0 0 8px; font-size:15px; line-height:1.35; }
.tt-type { display:inline-block; border-radius:10px; padding:1px 7px; font-size:11px; border:1px solid transparent; }
.tt-type-topic { color:#35e0d0; background:rgba(53,224,208,.12); border-color:rgba(53,224,208,.35); }
.tt-type-event { color:#5b8fff; background:rgba(91,143,255,.12); border-color:rgba(91,143,255,.35); }
.tt-type-fact { color:#ffc857; background:rgba(255,200,87,.12); border-color:rgba(255,200,87,.35); }
.tt-type-decision { color:#b58cff; background:rgba(181,140,255,.12); border-color:rgba(181,140,255,.35); }
.tt-muted { color:var(--dsw-alias-label-tertiary,#7fa4b3); font-size:11px; }
.tt-summary { margin-bottom:10px; color:var(--dsw-alias-label-primary,#e6f2f7); }
.tt-detail { margin-top:12px; }
.tt-kicker { margin-bottom:4px; font-size:10px; letter-spacing:.6px; text-transform:uppercase; color:var(--dsw-alias-label-tertiary,#7fa4b3); }
.tt-evidence { margin:8px 0; padding-left:8px; border-left:2px solid var(--dsw-alias-border-l2,#1c3a46); white-space:pre-wrap; word-break:break-word; font-size:12px; color:var(--dsw-alias-label-secondary,#b9ccd6); }
.tt-evidence-meta { font-size:10px; color:var(--dsw-alias-label-tertiary,#7fa4b3); margin-bottom:2px; }
.tt-related { display:block; width:100%; text-align:left; background:transparent; border:0; border-radius:6px; padding:3px 4px; color:var(--dsw-alias-link,#5b8fff); cursor:pointer; font-size:12px; }
.tt-related:hover { background:var(--dsw-alias-interactive-bg-hover,#17303e); }
.tt-empty { flex:1; display:flex; align-items:center; justify-content:center; padding:30px; text-align:center; color:var(--dsw-alias-label-tertiary,#7fa4b3); white-space:pre-wrap; }
.tt-error { color:var(--dsw-alias-state-error-primary,#ff6b6b); }
.tt-ok { color:var(--dsw-alias-state-success-primary,#41d98b); }
.tt-scroll { flex:1; min-height:0; overflow:auto; padding:16px 20px; }
.tt-timeline { display:flex; flex-direction:column; gap:4px; }
.tt-day { display:flex; gap:12px; padding:9px 0; border-bottom:1px dashed var(--dsw-alias-border-l2,#1c3a46); }
.tt-day-label { flex:none; width:62px; color:var(--dsw-alias-label-tertiary,#7fa4b3); font-size:12px; }
.tt-chips { display:flex; flex-wrap:wrap; gap:6px; }
.tt-chip { border:1px solid var(--dsw-alias-border-l2,#1c3a46); border-radius:12px; background:var(--dsw-alias-bg-layer-2,#10202b); color:var(--dsw-alias-label-primary,#e6f2f7); padding:2px 9px; font-size:12px; cursor:pointer; }
.tt-chip:hover { border-color:var(--dsw-alias-brand-primary,#4c8dff); }
.tt-searchbar { display:flex; gap:8px; margin-bottom:12px; }
.tt-searchbar .tt-input { flex:1; min-width:0; }
.tt-result { display:block; width:100%; text-align:left; background:var(--dsw-alias-bg-layer-1,#0c1c28); border:1px solid var(--dsw-alias-border-l2,#1c3a46); border-radius:8px; padding:8px 10px; margin-bottom:6px; color:var(--dsw-alias-label-primary,#e6f2f7); cursor:pointer; }
.tt-result:hover { background:var(--dsw-alias-interactive-bg-hover,#17303e); }
.tt-result-title { font-size:13px; margin-bottom:2px; }
.tt-settings { max-width:780px; margin:0 auto; padding:18px 20px 40px; }
.tt-settings h3 { margin:0 0 4px; font-size:15px; }
.tt-settings .tt-muted { margin-bottom:14px; }
.tt-field { margin:12px 0; display:flex; flex-direction:column; gap:5px; }
.tt-field label { font-size:12px; color:var(--dsw-alias-label-secondary,#b9ccd6); }
.tt-check { display:flex; align-items:center; gap:8px; margin:9px 0; font-size:12px; color:var(--dsw-alias-label-primary,#e6f2f7); }
.tt-check input { width:14px; height:14px; accent-color:var(--dsw-alias-brand-primary,#4c8dff); }
.tt-grid { display:grid; grid-template-columns:1fr 1fr; gap:0 14px; }
.tt-actions { display:flex; align-items:center; gap:8px; margin-top:14px; flex-wrap:wrap; }
.tt-note { margin-top:8px; font-size:11px; color:var(--dsw-alias-label-tertiary,#7fa4b3); }
.tt-settings-info { margin:10px 0 16px; padding:10px 12px; border:1px solid var(--dsw-alias-border-l2,#1c3a46); border-radius:8px; background:var(--dsw-alias-bg-layer-1,#0c1c28); }
.tt-settings-page { height:100%; min-height:0; overflow:auto; background:var(--dsw-alias-bg-base,#0b141b); color:var(--dsw-alias-label-primary,#e6f2f7); }
.tt-settings-page * { box-sizing:border-box; }
`;

    async function api(path, options = {}) {
      const response = await fetch(`/topic-threads${path}`, {
        ...options,
        headers: { 'Content-Type': 'application/json', ...(options.headers ?? {}) },
      });
      let data = null;
      try { data = await response.json(); } catch { /* ignore */ }
      if (!response.ok) {
        const message = data?.error?.message ?? data?.error ?? `HTTP ${response.status}`;
        throw new Error(typeof message === 'string' ? message : JSON.stringify(message));
      }
      return data;
    }

    function Styles() {
      return h('style', null, CSS);
    }

    function TopicIcon({ size = 18, active = false }) {
      const s = size ?? 18;
      return h('svg', {
        width: s,
        height: s,
        viewBox: '0 0 36 36',
        fill: 'none',
        'aria-hidden': true,
        style: { display: 'block', opacity: active ? 1 : 0.78 },
      },
        h('path', { d: 'M12.4 12.4 16.9 16.9M19.2 19.2l4.6 4.6M12.2 23.4l4.8-2.2M20.6 12.2l2.8 3.6', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' }),
        h('circle', { cx: 18, cy: 18, r: 4.2, fill: 'currentColor' }),
        h('circle', { cx: 9.6, cy: 9.8, r: 2.8, fill: 'currentColor' }),
        h('circle', { cx: 26.6, cy: 26.4, r: 2.8, fill: 'currentColor' }),
        h('circle', { cx: 9.9, cy: 26.2, r: 2.2, fill: 'currentColor' }),
        h('circle', { cx: 25.9, cy: 9.9, r: 2.2, fill: 'currentColor' }),
      );
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'topic-threads: client dictionaries');
        const t = ctx.locale.bind(NS);

        function GraphCanvas({ nodes, edges, selectedId, onSelect }) {
          const hostRef = React.useRef(null);
          const canvasRef = React.useRef(null);
          const dataRef = React.useRef({ nodes: [], links: [] });
          const selectedRef = React.useRef(null);
          const onSelectRef = React.useRef(null);
          const hoverRef = React.useRef(-1);
          const dragRef = React.useRef(-1);
          const dragPosRef = React.useRef(null);
          const tickCountRef = React.useRef(0);
          selectedRef.current = selectedId;
          onSelectRef.current = onSelect;

          React.useEffect(() => {
            const list = (nodes ?? []).map((n, i) => ({
              ...n,
              i,
              r: n.type === 'topic' ? 15 : n.type === 'decision' ? 11 : n.type === 'fact' ? 9 : 10,
              x: Math.cos(i * 1.7) * 220,
              y: Math.sin(i * 1.7) * 160,
              vx: 0,
              vy: 0,
            }));
            const idx = new Map(list.map(n => [n.id, n.i]));
            const links = (edges ?? []).map(e => ({ ...e, sId: e.s, tId: e.t, s: idx.get(e.s), t: idx.get(e.t) }))
              .filter(e => e.s !== undefined && e.t !== undefined);
            dataRef.current = { nodes: list, links };
            tickCountRef.current = 0;
          }, [nodes, edges]);

          React.useEffect(() => {
            const cv = canvasRef.current;
            const host = hostRef.current;
            if (!cv || !host) return undefined;
            const c2d = cv.getContext('2d');
            const theme = { text: '#d8f2fb' };
            const resize = () => {
              const rect = host.getBoundingClientRect();
              const dpr = window.devicePixelRatio || 1;
              const width = Math.max(1, rect.width);
              const height = Math.max(1, rect.height);
              cv.width = Math.floor(width * dpr);
              cv.height = Math.floor(height * dpr);
              cv.style.width = `${width}px`;
              cv.style.height = `${height}px`;
              c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
              try {
                const color = getComputedStyle(cv).getPropertyValue('--dsw-alias-label-primary').trim();
                if (color) theme.text = color;
              } catch { /* ignore */ }
            };
            resize();
            const ro = new ResizeObserver(resize);
            ro.observe(host);
            const maxTicksFor = (n) => (n > 400 ? 40 : n > 250 ? 80 : n > 120 ? 160 : 300);

            const draw = () => {
              const data = dataRef.current;
              const W = cv.clientWidth;
              const H = cv.clientHeight;
              c2d.clearRect(0, 0, W, H);
              const selected = selectedRef.current;
              const hover = hoverRef.current;
              for (const e of data.links) {
                const a = data.nodes[e.s];
                const b = data.nodes[e.t];
                if (!a || !b) continue;
                c2d.strokeStyle = e.rel === '属于' ? 'rgba(70,120,135,.42)' : e.rel === '因果' || e.rel === '导致' ? 'rgba(255,120,120,.7)' : e.rel === '支撑' ? 'rgba(90,230,170,.55)' : 'rgba(160,170,190,.42)';
                c2d.lineWidth = e.rel === '属于' ? 1 : 1.5;
                c2d.beginPath();
                c2d.moveTo(a.x, a.y);
                c2d.lineTo(b.x, b.y);
                c2d.stroke();
                if (e.rel !== '属于' && (selected === e.sId || selected === e.tId || hover === e.s || hover === e.t)) {
                  c2d.fillStyle = theme.text;
                  c2d.globalAlpha = 0.75;
                  c2d.font = '10px sans-serif';
                  c2d.fillText(String(e.rel), (a.x + b.x) / 2 + 3, (a.y + b.y) / 2 - 3);
                  c2d.globalAlpha = 1;
                }
              }
              for (const n of data.nodes) {
                const isSelected = selected === n.id;
                const isHover = hover === n.i;
                c2d.globalAlpha = isSelected || isHover ? 1 : 0.86;
                c2d.beginPath();
                c2d.arc(n.x, n.y, n.r, 0, 6.2832);
                c2d.fillStyle = n.type === 'topic' ? '#35e0d0' : n.type === 'event' ? '#5b8fff' : n.type === 'fact' ? '#ffc857' : '#b58cff';
                c2d.fill();
                if (n.type === 'topic') {
                  c2d.lineWidth = 2;
                  c2d.strokeStyle = 'rgba(200,255,255,.45)';
                  c2d.stroke();
                }
                if (isSelected) {
                  c2d.lineWidth = 3;
                  c2d.strokeStyle = theme.text;
                  c2d.stroke();
                }
                if (n.type === 'topic' || n.type === 'decision' || isSelected || isHover) {
                  c2d.fillStyle = theme.text;
                  c2d.font = n.type === 'topic' ? '12px "PingFang SC","Microsoft YaHei",sans-serif' : '11px "PingFang SC","Microsoft YaHei",sans-serif';
                  c2d.fillText(String(n.label ?? ''), n.x + n.r + 4, n.y + 4);
                }
                c2d.globalAlpha = 1;
              }
            };

            const tick = () => {
              const data = dataRef.current;
              const ns = data.nodes;
              const W = cv.clientWidth;
              const H = cv.clientHeight;
              if (tickCountRef.current < maxTicksFor(ns.length)) {
                for (const n of ns) {
                  n.vx = (n.vx || 0) + (W / 2 - n.x) * 0.0009;
                  n.vy = (n.vy || 0) + (H / 2 - n.y) * 0.0009;
                }
                for (let i = 0; i < ns.length; i++) {
                  const a = ns[i];
                  for (let j = i + 1; j < ns.length; j++) {
                    const b = ns[j];
                    const dx = b.x - a.x;
                    const dy = b.y - a.y;
                    const d2 = dx * dx + dy * dy + 0.01;
                    const d = Math.sqrt(d2);
                    const min = a.r + b.r + 26;
                    if (d < min) {
                      const f = ((min - d) / d) * 0.05;
                      a.vx -= dx * f; a.vy -= dy * f;
                      b.vx += dx * f; b.vy += dy * f;
                    } else if (d < 600) {
                      const f = 1400 / d2;
                      a.vx -= (dx / d) * f; a.vy -= (dy / d) * f;
                      b.vx += (dx / d) * f; b.vy += (dy / d) * f;
                    }
                  }
                }
                for (const e of data.links) {
                  const a = ns[e.s];
                  const b = ns[e.t];
                  if (!a || !b) continue;
                  const dx = b.x - a.x;
                  const dy = b.y - a.y;
                  const d = Math.sqrt(dx * dx + dy * dy) || 1;
                  const ideal = (a.type === 'topic' && b.type === 'topic') ? 230 : 150;
                  const f = (d - ideal) * 0.012;
                  a.vx += (dx / d) * f; a.vy += (dy / d) * f;
                  b.vx -= (dx / d) * f; b.vy -= (dy / d) * f;
                }
                for (const n of ns) {
                  if (n.i === dragRef.current) {
                    if (dragPosRef.current) { n.x = dragPosRef.current.x; n.y = dragPosRef.current.y; }
                    n.vx = 0; n.vy = 0;
                    continue;
                  }
                  n.vx *= 0.82; n.vy *= 0.82;
                  n.x += n.vx; n.y += n.vy;
                  n.x = Math.max(24, Math.min(W - 24, n.x));
                  n.y = Math.max(24, Math.min(H - 24, n.y));
                }
                tickCountRef.current++;
              }
              draw();
              raf = requestAnimationFrame(tick);
            };

            let raf = 0;
            const hit = (event) => {
              const rect = cv.getBoundingClientRect();
              const x = event.clientX - rect.left;
              const y = event.clientY - rect.top;
              let best = -1;
              let bestDistance = Infinity;
              for (const n of dataRef.current.nodes) {
                const d = Math.hypot(n.x - x, n.y - y);
                if (d < Math.max(n.r + 8, 18) && d < bestDistance) { best = n.i; bestDistance = d; }
              }
              return best;
            };
            const onMove = (event) => {
              const hitIndex = hit(event);
              hoverRef.current = hitIndex;
              cv.style.cursor = hitIndex >= 0 ? 'pointer' : 'default';
              if (dragRef.current >= 0) {
                const rect = cv.getBoundingClientRect();
                dragPosRef.current = { x: event.clientX - rect.left, y: event.clientY - rect.top };
              }
            };
            const onDown = (event) => {
              const hitIndex = hit(event);
              if (hitIndex >= 0) {
                dragRef.current = hitIndex;
                const rect = cv.getBoundingClientRect();
                dragPosRef.current = { x: event.clientX - rect.left, y: event.clientY - rect.top };
              }
            };
            const onUp = () => { dragRef.current = -1; dragPosRef.current = null; };
            const onClick = (event) => {
              const hitIndex = hit(event);
              if (hitIndex >= 0) {
                const node = dataRef.current.nodes[hitIndex];
                if (node) onSelectRef.current?.(node.id);
              }
            };
            cv.addEventListener('mousemove', onMove);
            cv.addEventListener('mousedown', onDown);
            window.addEventListener('mouseup', onUp);
            cv.addEventListener('click', onClick);
            raf = requestAnimationFrame(tick);
            return () => {
              cancelAnimationFrame(raf);
              ro.disconnect();
              cv.removeEventListener('mousemove', onMove);
              cv.removeEventListener('mousedown', onDown);
              window.removeEventListener('mouseup', onUp);
              cv.removeEventListener('click', onClick);
            };
          }, []);

          return h('div', { className: 'tt-graph', ref: hostRef }, h('canvas', { ref: canvasRef }));
        }

        function NodeDetails({ node, related, evidence, evidenceLoading, onSelect }) {
          if (!node) return h('div', { className: 'tt-muted' }, tr(t, 'noSelection'));
          const history = Array.isArray(node.history) ? node.history : [];
          return h('div', null,
            h('div', { className: 'tt-node-head' },
              h('span', { className: `tt-type tt-type-${node.type}` }, typeLabel(t, node.type)),
              h('span', { className: 'tt-muted' }, node.id),
              h('span', { className: 'tt-muted' }, node.time || ''),
            ),
            h('h3', { className: 'tt-node-label' }, node.label || node.id),
            node.summary ? h('div', { className: 'tt-summary' }, node.summary) : null,
            node.detail ? h('div', { className: 'tt-detail' },
              h('div', { className: 'tt-kicker' }, tr(t, 'detail')),
              h('div', null, node.detail),
            ) : null,
            history.length ? h('div', { className: 'tt-detail' },
              h('div', { className: 'tt-kicker' }, tr(t, 'history')),
              history.slice(-5).map((item, index) => h('div', { key: index, className: 'tt-muted' }, `${item.time || ''} ${item.summary || ''}`)),
            ) : null,
            related.length ? h('div', { className: 'tt-detail' },
              h('div', { className: 'tt-kicker' }, tr(t, 'related')),
              related.map((rel, index) => h('button', {
                key: index,
                className: 'tt-related',
                onClick: () => onSelect(rel.node),
              }, `${rel.rel} → ${rel.node.label}`)),
            ) : null,
            h('div', { className: 'tt-detail' },
              h('div', { className: 'tt-kicker' }, tr(t, 'evidence')),
              evidenceLoading ? h('div', { className: 'tt-muted' }, tr(t, 'loading'))
                : evidence && Array.isArray(evidence.messages) && evidence.messages.length
                  ? evidence.messages.map(m => h('div', { key: m.idx, className: 'tt-evidence' },
                    h('div', { className: 'tt-evidence-meta' }, `#${m.idx} ${m.tm || ''} ${m.role === 'human' ? tr(t, 'roleUser') : tr(t, 'roleAssistant')}`),
                    h('div', null, m.text),
                  ))
                  : h('div', { className: 'tt-muted' }, tr(t, 'noEvidence')),
            ),
          );
        }

        function TimelineTab({ scope, onSelect }) {
          const [nodes, setNodes] = React.useState([]);
          const [loading, setLoading] = React.useState(true);
          const [error, setError] = React.useState('');
          React.useEffect(() => {
            let alive = true;
            setLoading(true);
            api(`/api/timeline?scope=${encodeURIComponent(scope)}`)
              .then(data => { if (alive) { setNodes(data.nodes ?? []); setError(''); } })
              .catch(err => { if (alive) setError(String(err?.message ?? err)); })
              .finally(() => { if (alive) setLoading(false); });
            return () => { alive = false; };
          }, [scope]);
          if (loading) return h('div', { className: 'tt-empty' }, tr(t, 'loading'));
          if (error) return h('div', { className: 'tt-empty tt-error' }, error);
          if (!nodes.length) return h('div', { className: 'tt-empty' }, tr(t, 'timelineEmpty'));
          const groups = new Map();
          for (const node of nodes) {
            const day = String(node.time || '').slice(0, 5) || '??-??';
            if (!groups.has(day)) groups.set(day, []);
            groups.get(day).push(node);
          }
          const days = [...groups.keys()].sort().reverse();
          return h('div', { className: 'tt-scroll tt-timeline' },
            days.map(day => h('div', { key: day, className: 'tt-day' },
              h('div', { className: 'tt-day-label' }, day),
              h('div', { className: 'tt-chips' },
                groups.get(day).map(node => h('button', {
                  key: node.id,
                  className: 'tt-chip',
                  onClick: () => onSelect(node),
                }, `${typeLabel(t, node.type)} · ${node.label}`)),
              ),
            )),
          );
        }

        function SearchTab({ scope, onSelect }) {
          const [query, setQuery] = React.useState('');
          const [nodes, setNodes] = React.useState(null);
          const [loading, setLoading] = React.useState(false);
          const [error, setError] = React.useState('');
          const run = async (event) => {
            if (event) event.preventDefault();
            const q = query.trim();
            if (!q) return;
            setLoading(true);
            try {
              const data = await api(`/api/search?scope=${encodeURIComponent(scope)}&q=${encodeURIComponent(q)}&limit=30`);
              setNodes(data.nodes ?? []);
              setError('');
            } catch (err) {
              setNodes([]);
              setError(String(err?.message ?? err));
            } finally {
              setLoading(false);
            }
          };
          return h('div', { className: 'tt-scroll' },
            h('form', { className: 'tt-searchbar', onSubmit: run },
              h('input', {
                className: 'tt-input',
                value: query,
                onChange: event => setQuery(event.target.value),
                placeholder: tr(t, 'searchPlaceholder'),
              }),
              h('button', { className: 'tt-btn tt-btn-primary', type: 'submit', disabled: loading }, tr(t, loading ? 'loading' : 'searchButton')),
            ),
            error ? h('div', { className: 'tt-error' }, error) : null,
            nodes && nodes.length === 0 ? h('div', { className: 'tt-muted' }, tr(t, 'noSearchResults')) : null,
            nodes && nodes.map(node => h('button', {
              key: node.id,
              className: 'tt-result',
              onClick: () => onSelect(node),
            },
              h('div', { className: 'tt-result-title' }, `${typeLabel(t, node.type)} · ${node.label}`),
              h('div', { className: 'tt-muted' }, `${node.time || ''} ${node.summary || ''}`),
            )),
          );
        }

        function SettingsForm({ scope = '' }) {
          const [settings, setSettings] = React.useState(null);
          const [info, setInfo] = React.useState({});
          const [loading, setLoading] = React.useState(true);
          const [saving, setSaving] = React.useState(false);
          const [testing, setTesting] = React.useState(false);
          const [status, setStatus] = React.useState({ kind: '', text: '' });
          const [error, setError] = React.useState('');
          const query = scope ? `?scope=${encodeURIComponent(scope)}` : '';
          React.useEffect(() => {
            let alive = true;
            setLoading(true);
            api(`/api/settings${query}`)
              .then(data => {
                if (!alive) return;
                setSettings(data.settings);
                setInfo(data);
                setError('');
              })
              .catch(err => { if (alive) setError(String(err?.message ?? err)); })
              .finally(() => { if (alive) setLoading(false); });
            return () => { alive = false; };
          }, [query]);
          const update = (key, value) => setSettings(prev => ({ ...prev, [key]: value }));
          const save = async () => {
            if (!settings) return;
            setSaving(true);
            setStatus({ kind: '', text: '' });
            try {
              const data = await api('/api/settings', { method: 'POST', body: JSON.stringify({ patch: settings }) });
              setSettings(data.settings);
              setStatus({ kind: 'ok', text: tr(t, 'saved') });
              setError('');
            } catch (err) {
              setStatus({ kind: 'error', text: tr(t, 'saveFailed', { error: String(err?.message ?? err) }) });
            } finally {
              setSaving(false);
            }
          };
          const test = async () => {
            setTesting(true);
            setStatus({ kind: '', text: '' });
            try {
              const data = await api('/api/test-judge', { method: 'POST', body: JSON.stringify({}) });
              if (data.ok) setStatus({ kind: 'ok', text: tr(t, 'testOk', { ms: data.latencyMs ?? 0 }) });
              else setStatus({ kind: 'error', text: tr(t, 'testFail', { error: data.error || 'unknown' }) });
            } catch (err) {
              setStatus({ kind: 'error', text: tr(t, 'testFail', { error: String(err?.message ?? err) }) });
            } finally {
              setTesting(false);
            }
          };
          if (loading) return h('div', { className: 'tt-empty' }, tr(t, 'loading'));
          if (error) return h('div', { className: 'tt-empty tt-error' }, error);
          if (!settings) return h('div', { className: 'tt-empty' }, tr(t, 'loading'));
          const numberField = (key, label) => h('div', { className: 'tt-field', key },
            h('label', null, tr(t, label)),
            h('input', {
              className: 'tt-input',
              type: 'number',
              value: settings[key],
              onChange: event => update(key, Number(event.target.value)),
            }),
          );
          const toggle = (key, label) => h('label', { className: 'tt-check', key },
            h('input', { type: 'checkbox', checked: Boolean(settings[key]), onChange: event => update(key, event.target.checked) }),
            h('span', null, tr(t, label)),
          );
          const backfill = info.backfill;
          const lastError = info.lastJudgeError;
          return h('div', { className: 'tt-settings' },
            h('h3', null, tr(t, 'settingsTitle')),
            h('div', { className: 'tt-muted' }, `${tr(t, 'readOnlyDb')}: ${info.dbPath || ''} · ${tr(t, 'version')}: ${info.version || ''} · ${tr(t, 'scopes')}: ${info.scopeCount ?? 0}`),
            backfill && backfill.status === 'running' ? h('div', { className: 'tt-note' }, tr(t, 'backfillRunning', { progress: backfill.progress ?? 0, chunks: backfill.chunks ?? 0 })) : null,
            backfill && backfill.status === 'failed' ? h('div', { className: 'tt-note tt-error' }, tr(t, 'backfillFailed', { error: backfill.error || 'unknown' })) : null,
            lastError ? h('div', { className: 'tt-note tt-error' }, tr(t, 'lastJudgeError', { turn: lastError.turn, error: lastError.error })) : null,
            toggle('autoInject', 'autoInject'),
            toggle('autoUpdate', 'autoUpdate'),
            toggle('fallbackToMessages', 'fallback'),
            toggle('includeSubagents', 'includeSubagents'),
            h('div', { className: 'tt-grid' },
              numberField('maxCards', 'maxCards'),
              numberField('maxInjectChars', 'maxInjectChars'),
              numberField('judgeTimeoutMs', 'judgeTimeoutMs'),
              numberField('judgeMaxTokens', 'judgeMaxTokens'),
            ),
            h('div', { className: 'tt-field' },
              h('label', null, tr(t, 'judgeMode')),
              h('select', {
                className: 'tt-select',
                value: settings.judgeMode,
                onChange: event => update('judgeMode', event.target.value),
              },
                h('option', { value: 'local' }, tr(t, 'judgeLocal')),
                h('option', { value: 'dsh' }, tr(t, 'judgeDsh')),
              ),
            ),
            h('div', { className: 'tt-grid' },
              h('div', { className: 'tt-field' },
                h('label', null, tr(t, 'judgeBaseUrl')),
                h('input', { className: 'tt-input', value: settings.judgeBaseUrl, onChange: event => update('judgeBaseUrl', event.target.value) }),
              ),
              h('div', { className: 'tt-field' },
                h('label', null, tr(t, 'judgeModel')),
                h('input', { className: 'tt-input', value: settings.judgeModel, onChange: event => update('judgeModel', event.target.value) }),
              ),
            ),
            h('div', { className: 'tt-actions' },
              h('button', { className: 'tt-btn tt-btn-primary', disabled: saving, onClick: save }, tr(t, saving ? 'saving' : 'save')),
              h('button', { className: 'tt-btn', disabled: testing, onClick: test }, tr(t, testing ? 'testing' : 'test')),
              status.text ? h('span', { className: status.kind === 'ok' ? 'tt-ok' : 'tt-error' }, status.text) : null,
            ),
            h('div', { className: 'tt-note' }, tr(t, 'testNeedsSave')),
          );
        }

        function SettingsPage(props) {
          if (props && props.view === 'summary') return tr(t, 'summaryShort');
          return h('div', { className: 'tt-settings-page' },
            h(Styles),
            h(SettingsForm, {}),
          );
        }

        function TopicPanel() {
          const [scopes, setScopes] = React.useState([]);
          const [scope, setScope] = React.useState('');
          const [tab, setTab] = React.useState('graph');
          const [graph, setGraph] = React.useState(null);
          const [graphLoading, setGraphLoading] = React.useState(false);
          const [selectedId, setSelectedId] = React.useState(null);
          const [evidence, setEvidence] = React.useState(null);
          const [evidenceLoading, setEvidenceLoading] = React.useState(false);
          const [status, setStatus] = React.useState(null);
          const [error, setError] = React.useState('');
          const [refreshKey, setRefreshKey] = React.useState(0);
          const [scopesLoading, setScopesLoading] = React.useState(true);

          React.useEffect(() => {
            let alive = true;
            setScopesLoading(true);
            api('/api/scopes')
              .then(data => {
                if (!alive) return;
                const list = data.scopes ?? [];
                setScopes(list);
                setScope(prev => (prev && list.some(s => s.scope === prev)) ? prev : (list[0]?.scope ?? ''));
                setError('');
              })
              .catch(err => { if (alive) setError(String(err?.message ?? err)); })
              .finally(() => { if (alive) setScopesLoading(false); });
            return () => { alive = false; };
          }, [refreshKey]);

          React.useEffect(() => {
            if (!scope) { setGraph(null); return undefined; }
            let alive = true;
            setGraphLoading(true);
            setSelectedId(null);
            setEvidence(null);
            api(`/api/graph?scope=${encodeURIComponent(scope)}`)
              .then(data => { if (alive) { setGraph(data); setError(''); } })
              .catch(err => { if (alive) { setGraph(null); setError(String(err?.message ?? err)); } })
              .finally(() => { if (alive) setGraphLoading(false); });
            return () => { alive = false; };
          }, [scope, refreshKey]);

          React.useEffect(() => {
            if (!scope) { setStatus(null); return undefined; }
            let alive = true;
            api(`/api/status?scope=${encodeURIComponent(scope)}`)
              .then(data => { if (alive) setStatus(data); })
              .catch(() => { /* status is optional */ });
            return () => { alive = false; };
          }, [scope, refreshKey]);

          React.useEffect(() => {
            if (!scope || !selectedId) { setEvidence(null); setEvidenceLoading(false); return undefined; }
            let alive = true;
            setEvidenceLoading(true);
            api(`/api/evidence?scope=${encodeURIComponent(scope)}&id=${encodeURIComponent(selectedId)}`)
              .then(data => { if (alive) setEvidence(data); })
              .catch(() => { if (alive) setEvidence(null); })
              .finally(() => { if (alive) setEvidenceLoading(false); });
            return () => { alive = false; };
          }, [scope, selectedId]);

          const nodes = graph?.nodes ?? [];
          const edges = graph?.edges ?? [];
          const selected = selectedId ? nodes.find(n => n.id === selectedId) ?? null : null;
          const related = selected
            ? edges
              .filter(e => e.s === selected.id || e.t === selected.id)
              .map(e => {
                const otherId = e.s === selected.id ? e.t : e.s;
                const other = nodes.find(n => n.id === otherId);
                return other ? { rel: e.rel, node: other } : null;
              })
              .filter(Boolean)
            : [];
          const selectNode = (node) => {
            if (!node) return;
            setSelectedId(node.id);
            setTab('graph');
          };
          const refresh = () => setRefreshKey(key => key + 1);
          const tabs = [
            ['graph', 'graph'],
            ['timeline', 'timeline'],
            ['search', 'search'],
            ['settings', 'settings'],
          ];

          let body;
          if (tab === 'graph') {
            if (scopesLoading) body = h('div', { className: 'tt-empty' }, tr(t, 'loading'));
            else if (error) body = h('div', { className: 'tt-empty tt-error' }, error);
            else if (!scope) body = h('div', { className: 'tt-empty' }, `${tr(t, 'empty')}\n${tr(t, 'backfillHint')}\n${tr(t, 'importHint')}`);
            else if (graphLoading) body = h('div', { className: 'tt-empty' }, tr(t, 'loading'));
            else if (!graph || nodes.length === 0) body = h('div', { className: 'tt-empty' }, `${tr(t, 'noGraph')}\n${tr(t, 'backfillHint')}`);
            else {
              body = h('div', { className: 'tt-graph-layout' },
                h('div', { className: 'tt-graph-wrap' },
                  h('div', { className: 'tt-graph-hint' }, tr(t, 'graphHint')),
                  h(GraphCanvas, { nodes, edges, selectedId, onSelect: selectNode }),
                  h('div', { className: 'tt-legend' },
                    h('span', null, h('i', { style: { background: '#35e0d0' } }), typeLabel(t, 'topic')),
                    h('span', null, h('i', { style: { background: '#5b8fff' } }), typeLabel(t, 'event')),
                    h('span', null, h('i', { style: { background: '#ffc857' } }), typeLabel(t, 'fact')),
                    h('span', null, h('i', { style: { background: '#b58cff' } }), typeLabel(t, 'decision')),
                  ),
                ),
                h('aside', { className: 'tt-details' },
                  graph.truncated ? h('div', { className: 'tt-note' }, tr(t, 'truncated', { n: nodes.length })) : null,
                  h(NodeDetails, { node: selected, related, evidence, evidenceLoading, onSelect: selectNode }),
                ),
              );
            }
          } else if (tab === 'timeline') {
            body = scope ? h(TimelineTab, { scope, onSelect: selectNode }) : h('div', { className: 'tt-empty' }, tr(t, 'empty'));
          } else if (tab === 'search') {
            body = scope ? h(SearchTab, { scope, onSelect: selectNode }) : h('div', { className: 'tt-empty' }, tr(t, 'empty'));
          } else {
            body = h('div', { className: 'tt-scroll' }, h(SettingsForm, { scope }));
          }

          const backfill = status?.backfill;
          const lastError = status?.lastJudgeError;
          const counts = graph?.stats
            ? tr(t, 'counts', { nodes: graph.stats.nodes, edges: graph.stats.edges, messages: graph.stats.messages })
            : '';
          return h('div', { className: 'tt-root' },
            h(Styles),
            h('header', { className: 'tt-header' },
              h('div', null,
                h('div', { className: 'tt-title' }, tr(t, 'title')),
                h('div', { className: 'tt-sub' }, tr(t, 'subtitle')),
              ),
              h('div', { className: 'tt-controls' },
                h('select', {
                  className: 'tt-select',
                  value: scope,
                  onChange: event => setScope(event.target.value),
                  disabled: !scopes.length,
                },
                  scopes.length
                    ? scopes.map(s => h('option', { key: s.scope, value: s.scope }, `${s.label || s.scope} (${s.nodes})`))
                    : h('option', { value: '' }, tr(t, 'scopeSelect')),
                ),
                h('button', { className: 'tt-btn', onClick: refresh }, tr(t, 'refresh')),
              ),
            ),
            h('div', { className: 'tt-tabs' },
              tabs.map(([id, key]) => h('button', {
                key: id,
                className: `tt-tab${tab === id ? ' tt-on' : ''}`,
                onClick: () => setTab(id),
              }, tr(t, key))),
            ),
            h('div', { className: 'tt-status' },
              counts ? h('div', null, counts) : null,
              backfill && backfill.status === 'running' ? h('div', null, tr(t, 'backfillRunning', { progress: backfill.progress ?? 0, chunks: backfill.chunks ?? 0 })) : null,
              backfill && backfill.status === 'failed' ? h('div', { className: 'tt-error' }, tr(t, 'backfillFailed', { error: backfill.error || 'unknown' })) : null,
              lastError ? h('div', { className: 'tt-error' }, tr(t, 'lastJudgeError', { turn: lastError.turn, error: lastError.error })) : null,
            ),
            h('div', { className: 'tt-body' }, body),
          );
        }

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: 'topic-threads',
          order: 30,
          label: () => tr(t, 'nav'),
          locale: NS,
        }, TopicIcon));

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: 'topic-threads',
          locale: NS,
        }, TopicPanel));

        ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
          name: 'plugins.row.config',
          key: 'dsh-topic-threads#topic-threads',
          locale: NS,
        }, SettingsPage));
      },
    };
  },
});
