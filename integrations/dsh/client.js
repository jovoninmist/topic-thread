window.__ModuleLoader__.load({
  id: 'dsh-topic-threads',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'topicThreads';

    const zh = {
      nav: '话题记忆',
      conversationTab: '话题',
      currentConversation: '当前会话',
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
      timelineCount: '{n} 条记录 · {m} 个话题分支 · 按时间从早到晚',
      timelineHint: '点击节点看详情',
      timelineUnassigned: '未归类',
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
      graphHint: '点击节点看详情 · 拖动节点重排 · 滚轮缩放 · 拖动空白平移 · 双击空白复位',
      hideDetails: '隐藏详情',
      showDetails: '显示详情',
      zoomIn: '放大',
      zoomOut: '缩小',
      fitView: '适应画布',
      replayLayout: '重排',
      backfillHint: '从本会话重建话题图：/topic-backfill [--replace]',
      importHint: '导入旧版 .topic.db：/topic-import <路径> [--scope S] [--replace]',
    };

    const en = {
      nav: 'Topic threads',
      conversationTab: 'Topics',
      currentConversation: 'Current conversation',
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
      timelineCount: '{n} records · {m} topic branches · oldest to newest',
      timelineHint: 'Click a node for details',
      timelineUnassigned: 'Unassigned',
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
      graphHint: 'Click a node for details · drag nodes to rearrange · scroll to zoom · drag empty space to pan · double-click empty space to reset',
      hideDetails: 'Hide details',
      showDetails: 'Show details',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      fitView: 'Fit to view',
      replayLayout: 'Replay layout',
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

    // Force-directed graph layout: links pull (springs), all nodes repel
    // (Coulomb-like), a weak center force keeps the graph around the origin,
    // and an extra collision pass guarantees room for node circles and labels.
    //
    // Reference implementations:
    // - d3-force (velocity Verlet, link, many-body, collide) https://github.com/d3/d3-force
    // - d3-force-cluster (cluster-center attraction) https://github.com/ericsoco/d3-force-cluster
    // - d3-hierarchy pack (conflict-free circle packing) https://github.com/d3/d3-hierarchy
    const GRAPH_FORCE = {
      repulsion: 3000,
      linkDistance: 120,
      linkStrength: 0.12,
      centerStrength: 0.008,
      collidePadding: 42,
      collideIterations: 2,
      velocityDecay: 0.55,
      // Per-node speed cap. Repulsion and the topic-spring accumulate O(degree)
      // forces on hubs; without a cap a large star cluster can accelerate to
      // 1e20 coordinates in a few ticks and the fitView then renders nothing.
      maxSpeed: 120,
      alphaDecay: 0.03,
      alphaMin: 0.002,
      clusterStrength: 0.08,
      clusterSlotStrength: 0.25,
      clusterGap: 24,
    };

    function graphNodeRadius(type, degree) {
      if (type === 'topic') return 16 + Math.min(12, Math.sqrt(Math.max(1, degree)) * 2.3);
      if (type === 'decision') return 12;
      if (type === 'event') return 11;
      return 9;
    }

    function graphCharge(type) {
      if (type === 'topic') return 1.5;
      if (type === 'decision') return 1.15;
      return 1;
    }

    // Small convex hull used to draw a soft cluster boundary behind a topic's
    // nodes (the graph is clustered by topic, so each group gets one shape).
    function convexHull(points) {
      if (!points || points.length < 3) return points ? points.slice() : [];
      const pts = points.slice().sort((a, b) => a.x - b.x || a.y - b.y);
      const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
      const lower = [];
      for (const p of pts) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
        lower.push(p);
      }
      const upper = [];
      for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i];
        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
        upper.push(p);
      }
      lower.pop();
      upper.pop();
      return lower.concat(upper);
    }

    // Partition the graph into topic-centred clusters. Every topic starts a
    // cluster and floods its graph neighbourhood (multi-source BFS); components
    // without a topic become one cluster anchored at their best-connected node.
    function assignGraphClusters(list, adjacency) {
      const count = list.length;
      const clusterOf = new Int32Array(count).fill(-1);
      const anchors = [];
      const queue = [];
      for (let i = 0; i < count; i++) {
        if (list[i].type !== 'topic') continue;
        clusterOf[i] = anchors.length;
        anchors.push(i);
        queue.push(i);
      }
      let head = 0;
      while (head < queue.length) {
        const i = queue[head++];
        for (const j of adjacency[i]) {
          if (clusterOf[j] >= 0) continue;
          clusterOf[j] = clusterOf[i];
          queue.push(j);
        }
      }
      for (let i = 0; i < count; i++) {
        if (clusterOf[i] >= 0) continue;
        const id = anchors.length;
        clusterOf[i] = id;
        anchors.push(i);
        const members = [i];
        for (let cursor = 0; cursor < members.length; cursor++) {
          const x = members[cursor];
          for (const y of adjacency[x]) {
            if (clusterOf[y] >= 0) continue;
            clusterOf[y] = id;
            members.push(y);
          }
        }
        let anchor = i;
        for (const x of members) if (list[x].degree > list[anchor].degree) anchor = x;
        anchors[id] = anchor;
      }
      const clusters = anchors.map((anchor, id) => ({ anchor, members: [], slot: null }));
      for (let i = 0; i < count; i++) clusters[clusterOf[i]].members.push(i);
      return { clusterOf, clusters };
    }

    // Place cluster discs without overlap. The largest disc starts in the
    // middle and smaller ones are packed around it, then a short relaxation
    // pushes colliding discs apart while a slight shrink keeps the result
    // compact. This mirrors the idea of d3-hierarchy's circle `pack`.
    function packClusterCenters(radii, gap) {
      const count = radii.length;
      if (!count) return [];
      const order = radii.map((_, i) => i).sort((a, b) => radii[b] - radii[a]);
      const centers = new Array(count);
      centers[order[0]] = { x: 0, y: 0 };
      for (let pos = 1; pos < count; pos++) {
        const index = order[pos];
        const angle = pos * 2.399963229728653;
        const distance = radii[order[0]] + radii[index] + gap;
        centers[index] = { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance };
      }
      const separate = (shrink) => {
        let moved = false;
        for (let i = 0; i < count; i++) {
          for (let j = i + 1; j < count; j++) {
            const a = centers[i];
            const b = centers[j];
            let dx = b.x - a.x;
            let dy = b.y - a.y;
            let d = Math.hypot(dx, dy);
            if (d < 0.0001) {
              dx = 0.001 * (i + 1);
              dy = 0.001 * (j + 1);
              d = Math.hypot(dx, dy);
            }
            const min = radii[i] + radii[j] + gap;
            if (d >= min) continue;
            const push = (min - d) / 2;
            dx /= d;
            dy /= d;
            a.x -= dx * push;
            a.y -= dy * push;
            b.x += dx * push;
            b.y += dy * push;
            moved = true;
          }
        }
        if (shrink !== 1) {
          for (const center of centers) {
            center.x *= shrink;
            center.y *= shrink;
          }
        }
        return moved;
      };
      for (let i = 0; i < 500; i++) separate(0.997);
      for (let i = 0; i < 120; i++) if (!separate(1)) break;
      let cx = 0;
      let cy = 0;
      for (const center of centers) {
        cx += center.x;
        cy += center.y;
      }
      cx /= count;
      cy /= count;
      for (const center of centers) {
        center.x -= cx;
        center.y -= cy;
      }
      return centers;
    }

    function graphLayoutSignature(nodes, edges) {
      const nodePart = (nodes ?? []).map(n => `${n.id}:${n.type}`).sort().join(',');
      const edgePart = (edges ?? []).map(e => `${e.s}>${e.t}:${e.rel ?? ''}`).sort().join(',');
      return `${nodePart}|${edgePart}`;
    }

    // Two-phase cluster layout, adapted from the d3-force-cluster idea:
    // 1. let each topic pull its members into a compact cluster;
    // 2. measure each cluster, pack the cluster discs without overlap and
    //    put every topic anchor back at its slot, then settle again.
    function prepareForceGraph(sim, cfg = GRAPH_FORCE) {
      if (!sim || !sim.clusters || sim.clusters.length < 2) {
        if (sim) sim.clusterActive = false;
        return false;
      }
      const backup = sim.nodes.map(n => ({ x: n.x, y: n.y, vx: n.vx, vy: n.vy }));
      const rollback = () => {
        for (let i = 0; i < sim.nodes.length; i++) {
          const n = sim.nodes[i];
          const saved = backup[i];
          n.x = saved.x;
          n.y = saved.y;
          n.vx = saved.vx;
          n.vy = saved.vy;
        }
        sim.alpha = 1;
        sim.ticks = 0;
        sim.clusterActive = false;
        for (const cluster of sim.clusters) cluster.slot = null;
      };
      // A layout is accepted only while every coordinate stays finite and the
      // overall spread is plausible. This catches an unsettled / exploding
      // simulation before it reaches the canvas (the 125-node scope exposed
      // this when an arbitrary low tick budget cut the cooling short).
      const sane = () => {
        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;
        for (const n of sim.nodes) {
          if (!Number.isFinite(n.x) || !Number.isFinite(n.y)) return false;
          minX = Math.min(minX, n.x);
          maxX = Math.max(maxX, n.x);
          minY = Math.min(minY, n.y);
          maxY = Math.max(maxY, n.y);
        }
        return Math.max(maxX - minX, maxY - minY) < 50000;
      };

      sim.clusterActive = true;
      for (const cluster of sim.clusters) cluster.slot = null;
      // Run to the actual alpha minimum; never stop at a fixed low tick count.
      // The cooling budget is derived from alphaDecay so the phase always
      // reaches the same settled state regardless of graph size.
      const coolingTicks = Math.ceil(Math.log(cfg.alphaMin) / Math.log(1 - cfg.alphaDecay));
      const budget = Math.max(240, coolingTicks + 60);
      let steps = 0;
      while (sim.alpha > cfg.alphaMin && steps < budget) {
        stepForceGraph(sim, cfg);
        steps += 1;
      }
      if (sim.alpha > cfg.alphaMin || !sane()) {
        rollback();
        return false;
      }

      const extents = sim.clusters.map(cluster => {
        const anchor = sim.nodes[cluster.anchor];
        let extent = anchor.r;
        for (const i of cluster.members) {
          if (i === cluster.anchor) continue;
          const n = sim.nodes[i];
          extent = Math.max(extent, Math.hypot(n.x - anchor.x, n.y - anchor.y) + n.r);
        }
        return extent;
      });
      if (extents.some(extent => !Number.isFinite(extent))) {
        rollback();
        return false;
      }
      const centers = packClusterCenters(extents.map(extent => extent + 12), cfg.clusterGap);
      if (centers.some(center => !Number.isFinite(center.x) || !Number.isFinite(center.y))) {
        rollback();
        return false;
      }
      for (let c = 0; c < sim.clusters.length; c++) {
        const cluster = sim.clusters[c];
        const anchor = sim.nodes[cluster.anchor];
        const dx = centers[c].x - anchor.x;
        const dy = centers[c].y - anchor.y;
        for (const i of cluster.members) {
          const n = sim.nodes[i];
          n.x += dx;
          n.y += dy;
          n.vx = 0;
          n.vy = 0;
        }
        cluster.slot = { x: centers[c].x, y: centers[c].y };
      }
      sim.alpha = 1;
      sim.ticks = 0;
      steps = 0;
      while (sim.alpha > cfg.alphaMin && steps < budget) {
        stepForceGraph(sim, cfg);
        steps += 1;
      }
      if (sim.alpha > cfg.alphaMin || !sane()) {
        rollback();
        return false;
      }
      return true;
    }

    // Re-using a saved layout: the anchor's current position stands in for its
    // slot, so a dragged cluster stays where the user left it.
    function restoreClusterSlots(sim) {
      if (!sim || !sim.clusters || sim.clusters.length < 2) return false;
      sim.clusterActive = true;
      for (const cluster of sim.clusters) {
        const anchor = sim.nodes[cluster.anchor];
        cluster.slot = { x: anchor.x, y: anchor.y };
      }
      return true;
    }

    function createForceGraph(nodes, edges, seedPositions) {
      const list = (nodes ?? []).map((n, i) => ({
        ...n,
        i,
        r: 0,
        degree: 0,
        charge: graphCharge(n.type),
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        fixed: false,
      }));
      const index = new Map(list.map(n => [n.id, n]));
      const links = [];
      for (const e of edges ?? []) {
        const a = index.get(e.s);
        const b = index.get(e.t);
        if (!a || !b) continue;
        a.degree += 1;
        b.degree += 1;
        links.push({ ...e, s: a.i, t: b.i, sId: a.id, tId: b.id });
      }
      for (const n of list) n.r = graphNodeRadius(n.type, n.degree);

      const adjacency = list.map(() => []);
      for (const link of links) {
        adjacency[link.s].push(link.t);
        adjacency[link.t].push(link.s);
      }

      const { clusterOf, clusters } = assignGraphClusters(list, adjacency);

      const placed = new Array(list.length).fill(false);
      let centerX = 0;
      let centerY = 0;
      let centerCount = 0;
      for (const n of list) {
        const previous = seedPositions instanceof Map ? seedPositions.get(n.id) : null;
        if (previous && Number.isFinite(previous.x) && Number.isFinite(previous.y)) {
          n.x = previous.x;
          n.y = previous.y;
          placed[n.i] = true;
          centerX += previous.x;
          centerY += previous.y;
          centerCount += 1;
        }
      }
      for (let pass = 0; pass < 2; pass++) {
        for (const n of list) {
          if (placed[n.i]) continue;
          for (const other of adjacency[n.i]) {
            if (!placed[other]) continue;
            const base = list[other];
            const angle = n.i * 2.399963229728653 + other * 0.37;
            const distance = n.r + base.r + 70;
            n.x = base.x + Math.cos(angle) * distance;
            n.y = base.y + Math.sin(angle) * distance;
            placed[n.i] = true;
            break;
          }
        }
      }
      centerX = centerCount ? centerX / centerCount : 0;
      centerY = centerCount ? centerY / centerCount : 0;
      for (const n of list) {
        if (placed[n.i]) continue;
        const angle = n.i * 2.399963229728653;
        const radius = 42 * Math.sqrt(n.i + 1);
        n.x = centerX + Math.cos(angle) * radius;
        n.y = centerY + Math.sin(angle) * radius;
        placed[n.i] = true;
      }

      const size = list.length;
      return {
        nodes: list,
        links,
        alpha: 1,
        ticks: 0,
        collidePadding: size > 300 ? 14 : size > 120 ? 24 : GRAPH_FORCE.collidePadding,
        clusterOf,
        clusters,
        clusterActive: false,
      };
    }

    function stepForceGraph(sim, cfg = GRAPH_FORCE) {
      const nodes = sim.nodes;
      const links = sim.links;
      const count = nodes.length;
      if (!count) {
        sim.alpha = 0;
        return sim;
      }
      const alpha = sim.alpha;

      // Repulsion: every pair pushes apart, topics carry a little more charge.
      for (let i = 0; i < count; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < count; j++) {
          const b = nodes[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let d2 = dx * dx + dy * dy;
          if (d2 < 0.0001) {
            dx = 0.001 + i * 0.0001;
            dy = 0.001 + j * 0.0001;
            d2 = dx * dx + dy * dy;
          }
          const d = Math.sqrt(d2);
          const strength = Math.min((cfg.repulsion * a.charge * b.charge) / d2, 40) * alpha;
          const ux = dx / d;
          const uy = dy / d;
          a.vx -= ux * strength;
          a.vy -= uy * strength;
          b.vx += ux * strength;
          b.vy += uy * strength;
        }
      }

      // Attraction: links behave like springs toward a comfortable distance.
      for (const link of links) {
        const a = nodes[link.s];
        const b = nodes[link.t];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d = Math.sqrt(dx * dx + dy * dy);
        if (d < 0.0001) {
          dx = 0.001;
          dy = 0.001;
          d = Math.sqrt(dx * dx + dy * dy);
        }
        const ideal = a.type === 'topic' && b.type === 'topic' ? cfg.linkDistance * 1.7 : cfg.linkDistance;
        const weight = 1 / Math.max(1, Math.min(a.degree || 1, b.degree || 1));
        const strength = (d - ideal) * cfg.linkStrength * weight * alpha;
        const ux = dx / d;
        const uy = dy / d;
        a.vx += ux * strength;
        a.vy += uy * strength;
        b.vx -= ux * strength;
        b.vy -= uy * strength;
      }

      // Cluster attraction (d3-force-cluster's "pull members to their center"):
      // non-anchor members are pulled toward their topic; anchors are held
      // near their packed slot so neighbouring clusters do not merge again.
      if (sim.clusterActive && sim.clusters) {
        for (let i = 0; i < count; i++) {
          const n = nodes[i];
          if (n.fixed) continue;
          const cluster = sim.clusters[sim.clusterOf[i]];
          if (!cluster) continue;
          if (i === cluster.anchor) {
            if (cluster.slot) {
              n.vx += (cluster.slot.x - n.x) * cfg.clusterSlotStrength * alpha;
              n.vy += (cluster.slot.y - n.y) * cfg.clusterSlotStrength * alpha;
            }
          } else {
            const anchor = nodes[cluster.anchor];
            n.vx += (anchor.x - n.x) * cfg.clusterStrength * alpha;
            n.vy += (anchor.y - n.y) * cfg.clusterStrength * alpha;
          }
        }
      }

      // A weak gravity toward the origin prevents separate components drifting away.
      for (const n of nodes) {
        if (n.fixed) {
          n.vx = 0;
          n.vy = 0;
          continue;
        }
        n.vx += -n.x * cfg.centerStrength * alpha;
        n.vy += -n.y * cfg.centerStrength * alpha;
        n.vx *= cfg.velocityDecay;
        n.vy *= cfg.velocityDecay;
        // A star cluster accumulates one spring per child on its topic anchor;
        // without a speed cap a 138-node cluster throws the anchor ~4,000 px
        // on the first tick and the layout never recovers before it cools.
        const maxSpeed = cfg.maxSpeed ?? GRAPH_FORCE.maxSpeed;
        const speed = Math.hypot(n.vx, n.vy);
        if (speed > maxSpeed) {
          n.vx *= maxSpeed / speed;
          n.vy *= maxSpeed / speed;
        }
        n.x += n.vx;
        n.y += n.vy;
      }

      const padding = sim.collidePadding ?? cfg.collidePadding;
      for (let iteration = 0; iteration < cfg.collideIterations; iteration++) {
        for (let i = 0; i < count; i++) {
          const a = nodes[i];
          for (let j = i + 1; j < count; j++) {
            const b = nodes[j];
            let dx = b.x - a.x;
            let dy = b.y - a.y;
            let d = Math.sqrt(dx * dx + dy * dy);
            const min = a.r + b.r + padding;
            if (d >= min) continue;
            if (d < 0.0001) {
              dx = 0.001;
              dy = 0.001;
              d = Math.sqrt(dx * dx + dy * dy);
            }
            if (a.fixed && b.fixed) continue;
            const overlap = (min - d) / d;
            const ox = dx * overlap;
            const oy = dy * overlap;
            if (a.fixed) {
              b.x += ox;
              b.y += oy;
            } else if (b.fixed) {
              a.x -= ox;
              a.y -= oy;
            } else {
              a.x -= ox * 0.5;
              a.y -= oy * 0.5;
              b.x += ox * 0.5;
              b.y += oy * 0.5;
            }
          }
        }
      }

      sim.alpha = alpha * (1 - cfg.alphaDecay);
      sim.ticks += 1;
      return sim;
    }

    const CSS = `
.tt-root { height:100%; min-height:0; display:flex; flex-direction:column; background:var(--dsw-alias-bg-base,#0b141b); color:var(--dsw-alias-label-primary,#e6f2f7); font-size:13px; line-height:1.5; }
.tt-root * { box-sizing:border-box; }
.tt-embedded { background:var(--dsw-alias-bg-layer-1,#0c1c28); }
.tt-header { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; padding:14px 20px 10px; border-bottom:1px solid var(--dsw-alias-border-l2,#1c3a46); }
.tt-title { font-size:18px; font-weight:600; letter-spacing:.2px; }
.tt-sub { margin-top:3px; font-size:11px; color:var(--dsw-alias-label-tertiary,#7fa4b3); }
.tt-controls { display:flex; align-items:center; gap:8px; flex-wrap:wrap; justify-content:flex-end; }
.tt-conversation-view { flex:1 1 0; min-height:0; height:100%; display:flex; flex-direction:column; box-sizing:border-box; overflow:hidden; isolation:isolate; padding-bottom:calc(var(--dsh-composer-height, 152px) + 8px); }
.tt-current-scope { max-width:240px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; padding:5px 9px; border:1px solid var(--dsw-alias-border-l2,#1c3a46); border-radius:7px; font-size:12px; color:var(--dsw-alias-label-secondary,#a9c1cd); }
.tt-select, .tt-input { background:var(--dsw-alias-bg-layer-2,#10202b); color:var(--dsw-alias-label-primary,#e6f2f7); border:1px solid var(--dsw-alias-border-l2,#1c3a46); border-radius:7px; padding:5px 8px; font-size:12px; outline:none; }
.tt-input:focus, .tt-select:focus { border-color:var(--dsw-alias-brand-primary,#4c8dff); }
.tt-select { max-width:240px; }
.tt-btn { background:var(--dsw-alias-bg-layer-2,#10202b); color:var(--dsw-alias-label-primary,#e6f2f7); border:1px solid var(--dsw-alias-border-l2,#1c3a46); border-radius:7px; padding:5px 10px; font-size:12px; cursor:pointer; }
.tt-btn:hover { background:var(--dsw-alias-interactive-bg-hover,#17303e); }
.tt-btn-primary { background:var(--dsw-alias-brand-primary,#2f6fed); border-color:var(--dsw-alias-brand-primary,#2f6fed); color:#fff; }
.tt-btn-primary:hover { background:var(--dsw-alias-brand-primary,#3b7bf5); }
.tt-btn:disabled { opacity:.5; cursor:default; }
.tt-tabs { display:flex; align-items:center; gap:2px; box-sizing:border-box; min-height:32px; padding:4px 6px; border-bottom:0.5px solid var(--dsw-alias-border-l2,#1c3a46); background:var(--dsw-alias-bg-layer-1,#0c1c28); }
.tt-tab { display:inline-flex; align-items:center; height:20px; padding:0 7px; border:0; border-radius:var(--dsw-radius-sm,6px); background:transparent; color:var(--dsw-alias-label-tertiary,#7fa4b3); font-size:12px; line-height:1; cursor:pointer; white-space:nowrap; }
.tt-tab:hover { color:var(--dsw-alias-label-primary,#e6f2f7); background:var(--dsw-alias-interactive-bg-hover,#17303e); }
.tt-tab.tt-on { color:var(--dsw-alias-label-primary,#e6f2f7); background:var(--dsw-alias-interactive-bg-hover,#17303e); font-weight:500; }
.tt-tab-refresh { margin-left:8px; font-size:11px; }
.tt-status { min-height:0; padding:6px 8px 0; font-size:11px; color:var(--dsw-alias-label-tertiary,#7fa4b3); display:flex; flex-direction:column; gap:2px; }
.tt-status:empty { display:none; }
.tt-body { flex:1; min-height:0; display:flex; }
.tt-graph-layout { flex:1; min-height:0; display:flex; }
.tt-graph-wrap { flex:1; min-width:0; min-height:0; position:relative; display:flex; flex-direction:column; background-color:var(--dsw-alias-bg-layer-1,#0c1c28); background-image:radial-gradient(circle, color-mix(in srgb, var(--dsw-alias-label-tertiary,#7fa4b3) 20%, transparent) 1px, transparent 1.2px); background-size:22px 22px; }
.tt-timeline-pane { flex:1; min-width:0; min-height:0; position:relative; display:flex; flex-direction:column; background:var(--dsw-alias-bg-base,#0b141b); }
.tt-timeline-pane .tt-timeline-meta { padding-right:96px; }
.tt-timeline-pane .tt-details-toggle { z-index:6; }
.tt-graph { flex:1; min-height:0; position:relative; }
.tt-graph canvas { display:block; width:100%; height:100%; touch-action:none; }
.tt-graph-hint { position:absolute; left:12px; top:10px; max-width:calc(100% - 128px); font-size:12px; line-height:1.5; color:var(--dsw-alias-label-secondary,#a9c1cd); pointer-events:none; }
.tt-legend { position:absolute; left:12px; bottom:10px; display:flex; gap:10px; align-items:center; padding:5px 9px; border:0; border-radius:8px; background:var(--dsw-alias-bg-overlay,rgba(6,16,24,.72)); backdrop-filter:blur(8px); font-size:11px; color:var(--dsw-alias-label-secondary,#a9c1cd); opacity:.58; transition:opacity .15s ease; }
.tt-legend:hover { opacity:1; }
.tt-legend i { display:inline-block; width:9px; height:9px; border-radius:50%; margin-right:4px; vertical-align:-1px; }
.tt-graph-tools { position:absolute; right:12px; bottom:10px; z-index:2; display:flex; gap:4px; align-items:center; opacity:.58; transition:opacity .15s ease; }
.tt-graph-tools:hover, .tt-graph-tools:focus-within { opacity:1; }
.tt-graph-btn { min-width:26px; height:26px; padding:0 7px; display:inline-flex; align-items:center; justify-content:center; border:0; border-radius:7px; background:transparent; color:var(--dsw-alias-label-secondary,#a9c1cd); font-size:14px; line-height:1; cursor:pointer; }
.tt-graph-btn:hover { color:var(--dsw-alias-label-primary,#e6f2f7); background:var(--dsw-alias-interactive-bg-hover,#17303e); }
.tt-graph-btn:focus-visible { outline:1.5px solid var(--dsw-alias-brand-primary,#4c8dff); outline-offset:1px; }
.tt-graph-fit { padding:0; }
.tt-icon { display:block; width:16px; height:16px; flex:none; }
.tt-details { width:288px; max-width:34%; flex:none; border-left:1px solid var(--dsw-alias-border-l2,#1c3a46); background:var(--dsw-alias-bg-layer-1,#0c1c28); padding:12px 14px 16px; overflow:auto; }
.tt-details-head { display:flex; align-items:center; justify-content:space-between; gap:8px; margin:0 0 10px; padding-bottom:8px; border-bottom:1px solid var(--dsw-alias-border-l2,#1c3a46); }
.tt-details-title { font-size:11px; font-weight:600; letter-spacing:.5px; color:var(--dsw-alias-label-secondary,#a9c1cd); }
.tt-details-toggle { position:absolute; top:8px; right:8px; z-index:3; display:inline-flex; align-items:center; justify-content:center; width:28px; height:28px; border:0; border-radius:7px; padding:0; background:transparent; color:var(--dsw-alias-label-secondary,#a9c1cd); opacity:.6; transition:opacity .15s ease, background .15s ease; cursor:pointer; }
.tt-details-toggle:hover, .tt-details-toggle:focus-visible { opacity:1; color:var(--dsw-alias-label-primary,#e6f2f7); background:var(--dsw-alias-interactive-bg-hover,#17303e); }
.tt-details-toggle:focus-visible { outline:1.5px solid var(--dsw-alias-brand-primary,#4c8dff); outline-offset:1px; }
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
.tt-timeline-scroll { padding:14px 20px 28px; }
.tt-timeline-meta { margin:0 0 12px; font-size:11px; color:var(--dsw-alias-label-secondary,#a9c1cd); }
.tt-timeline-tree { position:relative; margin:0 auto; }
.tt-timeline-ruler { position:sticky; top:0; z-index:5; height:48px; background:var(--dsw-alias-bg-base,#0b141b); border-bottom:1px solid var(--dsw-alias-border-l2,#1c3a46); }
.tt-timeline-dayband { position:absolute; top:0; height:18px; display:flex; align-items:center; justify-content:center; border-bottom:1px solid var(--dsw-alias-border-l2,#1c3a46); font-size:10px; letter-spacing:.4px; color:var(--dsw-alias-label-secondary,#a9c1cd); box-sizing:border-box; }
.tt-timeline-tick { position:absolute; top:19px; width:60px; height:29px; margin-left:-30px; padding-top:1px; text-align:center; line-height:1.3; pointer-events:none; }
.tt-timeline-tick::after { content:''; position:absolute; left:50%; bottom:0; height:6px; border-left:1px solid var(--dsw-alias-border-l2,#1c3a46); }
.tt-timeline-tick-time { display:block; font-size:12px; font-variant-numeric:tabular-nums; color:var(--dsw-alias-label-primary,#e6f2f7); }
.tt-timeline-body { position:relative; }
.tt-timeline-lines { position:absolute; left:0; top:0; z-index:0; pointer-events:none; overflow:visible; }
.tt-tl-guide { stroke:var(--dsw-alias-border-l2,#1c3a46); stroke-width:1; opacity:.3; }
.tt-tl-stem { stroke:var(--dsw-alias-brand-primary,#4c8dff); stroke-width:1; stroke-dasharray:2 4; opacity:.35; }
.tt-tl-topic-link { stroke:var(--dsw-alias-brand-primary,#4c8dff); stroke-width:1.4; stroke-opacity:.6; stroke-dasharray:6 4; stroke-linecap:round; }
.tt-tl-branch { fill:none; stroke:var(--dsw-alias-brand-primary,#4c8dff); stroke-width:1.4; stroke-opacity:.42; stroke-linejoin:round; stroke-linecap:round; }
.tt-tl-trunk { fill:none; stroke:var(--dsw-alias-brand-primary,#4c8dff); stroke-width:1.6; stroke-opacity:.52; stroke-linejoin:round; }
.tt-tl-node { position:absolute; z-index:2; display:flex; align-items:center; gap:6px; max-width:240px; padding:2px 5px 2px 0; border:0; border-radius:6px; background:transparent; color:var(--dsw-alias-label-primary,#e6f2f7); text-align:left; font:inherit; white-space:nowrap; cursor:pointer; }
.tt-tl-node:hover { background:var(--dsw-alias-interactive-bg-hover,#17303e); }
.tt-tl-node.tt-tl-on { background:var(--dsw-alias-interactive-bg-hover,#17303e); box-shadow:0 0 0 1px var(--dsw-alias-brand-primary,#4c8dff) inset; }
.tt-tl-node:focus-visible { outline:2px solid var(--dsw-alias-brand-primary,#4c8dff); outline-offset:-2px; }
.tt-tl-leaf { transform:translate(-4px,-50%); font-size:12px; }
.tt-tl-root { transform:translate(-6px,-50%); font-size:13px; font-weight:600; }
.tt-tl-dot { flex:none; border-radius:50%; box-shadow:0 0 0 2px var(--dsw-alias-bg-base,#0b141b); }
.tt-tl-leaf .tt-tl-dot { width:9px; height:9px; }
.tt-tl-root .tt-tl-dot { width:12px; height:12px; }
.tt-tl-label { overflow:hidden; text-overflow:ellipsis; }
.tt-tl-type { flex:none; font-size:10px; font-weight:400; color:var(--dsw-alias-label-tertiary,#7fa4b3); }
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
      __test: {
        createForceGraph,
        stepForceGraph,
        prepareForceGraph,
        restoreClusterSlots,
        assignGraphClusters,
        packClusterCenters,
        graphNodeRadius,
        GRAPH_FORCE,
      },
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'topic-threads: client dictionaries');
        const t = ctx.locale.bind(NS);
        // Node positions survive tab switches and refreshes in this page session.
        const graphMemory = new Map();

        function GraphCanvas({ scope, nodes, edges, selectedId, onSelect }) {
          const hostRef = React.useRef(null);
          const canvasRef = React.useRef(null);
          const actionsRef = React.useRef(null);
          const propsRef = React.useRef({ selectedId, onSelect });
          propsRef.current = { selectedId, onSelect };

          React.useEffect(() => {
            const cv = canvasRef.current;
            const host = hostRef.current;
            if (!cv || !host) return undefined;
            const c2d = cv.getContext('2d');
            if (!c2d) return undefined;

            let memory = graphMemory.get(scope);
            if (!memory) { memory = { positions: new Map() }; graphMemory.set(scope, memory); }
            if (!(memory.positions instanceof Map)) memory.positions = new Map();

            const signature = graphLayoutSignature(nodes, edges);
            const sim = createForceGraph(nodes, edges, memory.positions);
            const warm = () => {
              const warmTicks = sim.nodes.length > 300 ? 24 : sim.nodes.length > 120 ? 48 : 96;
              for (let i = 0; i < warmTicks; i++) stepForceGraph(sim);
            };
            const reused = memory.signature === signature && restoreClusterSlots(sim);
            if (reused || prepareForceGraph(sim)) {
              sim.alpha = Math.max(sim.alpha, 0.08);
            } else {
              warm();
            }
            memory.signature = signature;
            for (const n of sim.nodes) memory.positions.set(n.id, { x: n.x, y: n.y });

            let W = 0;
            let H = 0;
            let dpr = 1;
            let view = { k: 1, x: 0, y: 0 };
            let autoFit = true;
            let hover = -1;
            let drag = null;
            let pan = null;
            let raf = 0;
            let disposed = false;
            let observer = null;
            const reduceMotion = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
              && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const introStartedAt = performance.now();
            const theme = { text: '#d8f2fb', bg: '#0c1c28', muted: '#7fa4b3' };
            const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
            const nodeColor = (type) => type === 'topic' ? '#35e0d0' : type === 'event' ? '#5b8fff' : type === 'fact' ? '#ffc857' : '#b58cff';
            const rememberPositions = () => {
              for (const n of sim.nodes) memory.positions.set(n.id, { x: n.x, y: n.y });
            };
            const readTheme = () => {
              try {
                const styles = getComputedStyle(cv);
                const text = styles.getPropertyValue('--dsw-alias-label-primary').trim();
                const bg = styles.getPropertyValue('--dsw-alias-bg-layer-1').trim();
                const muted = styles.getPropertyValue('--dsw-alias-label-tertiary').trim();
                if (text) theme.text = text;
                if (bg) theme.bg = bg;
                if (muted) theme.muted = muted;
              } catch { /* theme tokens are optional */ }
            };

            const fitView = () => {
              if (!W || !H || !sim.nodes.length) return;
              let minX = Infinity;
              let maxX = -Infinity;
              let minY = Infinity;
              let maxY = -Infinity;
              for (const n of sim.nodes) {
                minX = Math.min(minX, n.x - n.r);
                maxX = Math.max(maxX, n.x + n.r);
                minY = Math.min(minY, n.y - n.r);
                maxY = Math.max(maxY, n.y + n.r);
              }
              const padX = 30;
              const padTop = 36;
              const padBottom = 34;
              const width = Math.max(1, maxX - minX);
              const height = Math.max(1, maxY - minY);
              const k = clamp(Math.min((W - padX * 2) / width, (H - padTop - padBottom) / height), 0.16, 1.8);
              view = {
                k,
                x: W / 2 - ((minX + maxX) / 2) * k,
                y: padTop + (H - padTop - padBottom) / 2 - ((minY + maxY) / 2) * k,
              };
            };

            const draw = () => {
              if (!W || !H) return;
              c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
              c2d.clearRect(0, 0, W, H);
              // A short ease-out entrance (Obsidian's graph settles in rather
              // than popping in). It only scales/fades the render, not the
              // built layout or node hit boxes.
              const intro = reduceMotion ? 1
                : 1 - Math.pow(1 - clamp((performance.now() - introStartedAt) / 420, 0, 1), 3);
              const ns = sim.nodes;
              const selected = propsRef.current.selectedId || null;
              const hovered = hover >= 0 && ns[hover] ? ns[hover].id : null;
              let focusSet = null;
              if (selected) {
                focusSet = new Set([selected]);
                for (const link of sim.links) {
                  if (link.sId === selected) focusSet.add(link.tId);
                  else if (link.tId === selected) focusSet.add(link.sId);
                }
              } else if (hovered) {
                // Obsidian-style hover spotlight: hovering a node highlights
                // its neighbourhood before the user commits to a click.
                focusSet = new Set([hovered]);
                for (const link of sim.links) {
                  if (link.sId === hovered) focusSet.add(link.tId);
                  else if (link.tId === hovered) focusSet.add(link.sId);
                }
              }
              const isActiveLink = (link) =>
                (selected && (link.sId === selected || link.tId === selected))
                || (hovered && (link.sId === hovered || link.tId === hovered));
              const pos = ns.map(n => {
                const sr = Math.max(2.5, n.r * view.k);
                return { x: n.x * view.k + view.x, y: n.y * view.k + view.y, r: sr };
              });

              // Soft topic-cluster hulls: group first, then nodes and labels.
              // Low-opacity fill + dashed outline recall clustering tools such
              // as Kumu/Gephi without adding extra shapes to the node legend.
              if (sim.clusterActive && sim.clusters && sim.clusters.length > 1) {
                for (const cluster of sim.clusters) {
                  if (!cluster.members || cluster.members.length < 2) continue;
                  const points = [];
                  for (const member of cluster.members) {
                    const p = pos[member];
                    if (!p) continue;
                    const pad = 10 + Math.min(8, p.r * 0.25);
                    const reach = p.r + pad;
                    points.push(
                      { x: p.x - reach, y: p.y - reach },
                      { x: p.x + reach, y: p.y - reach },
                      { x: p.x + reach, y: p.y + reach },
                      { x: p.x - reach, y: p.y + reach },
                    );
                  }
                  const hull = convexHull(points);
                  if (hull.length < 3) continue;
                  const involved = focusSet ? cluster.members.some(i => focusSet.has(ns[i].id)) : true;
                  c2d.save();
                  c2d.globalAlpha = (involved ? 1 : 0.2) * intro;
                  c2d.beginPath();
                  const first = hull[0];
                  const last = hull[hull.length - 1];
                  c2d.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
                  for (let i = 0; i < hull.length; i++) {
                    const point = hull[i];
                    const next = hull[(i + 1) % hull.length];
                    c2d.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
                  }
                  c2d.closePath();
                  c2d.fillStyle = 'rgba(53,224,208,0.05)';
                  c2d.fill();
                  c2d.strokeStyle = 'rgba(53,224,208,0.24)';
                  c2d.lineWidth = 1;
                  c2d.setLineDash([4, 5]);
                  c2d.stroke();
                  c2d.restore();
                }
              }

              c2d.lineCap = 'round';
              for (const link of sim.links) {
                const a = pos[link.s];
                const b = pos[link.t];
                if (!a || !b) continue;
                const active = Boolean(isActiveLink(link));
                const rel = String(link.rel ?? '');
                // Obsidian-style quiet default links; only meaningful
                // relations keep a semantic color. Node type colors stay.
                const linkColor = rel === '属于' ? theme.muted
                  : (rel === '因果' || rel === '导致') ? 'rgb(255,120,120)'
                    : rel === '支撑' ? 'rgb(90,230,170)' : 'rgb(150,162,186)';
                c2d.globalAlpha = (active ? 0.95 : (focusSet ? 0.14 : 0.44)) * intro;
                c2d.strokeStyle = linkColor;
                c2d.lineWidth = active ? 1.8 : 1.1;
                c2d.beginPath();
                c2d.moveTo(a.x, a.y);
                c2d.lineTo(b.x, b.y);
                c2d.stroke();
                if (active) {
                  // Direction only when a link is in focus; always-on arrow
                  // heads would turn the 53-node star into visual noise.
                  const angle = Math.atan2(b.y - a.y, b.x - a.x);
                  const tipX = b.x - Math.cos(angle) * (b.r + 2);
                  const tipY = b.y - Math.sin(angle) * (b.r + 2);
                  const arrowSize = Math.min(9, Math.max(5, 4 + view.k * 2));
                  c2d.beginPath();
                  c2d.moveTo(tipX, tipY);
                  c2d.lineTo(tipX - Math.cos(angle - 0.45) * arrowSize, tipY - Math.sin(angle - 0.45) * arrowSize);
                  c2d.lineTo(tipX - Math.cos(angle + 0.45) * arrowSize, tipY - Math.sin(angle + 0.45) * arrowSize);
                  c2d.closePath();
                  c2d.fillStyle = linkColor;
                  c2d.fill();
                }
              }
              c2d.globalAlpha = 1;

              c2d.font = '10px "PingFang SC","Microsoft YaHei",sans-serif';
              for (const link of sim.links) {
                if (!link.rel || !isActiveLink(link)) continue;
                const text = String(link.rel);
                // "属于" is the default relation and would repeat a dozen times
                // around a hovered/selected topic; leave it to the details
                // panel's Related list and draw only the meaningful relations.
                if (text === '属于') continue;
                const a = pos[link.s];
                const b = pos[link.t];
                if (!a || !b) continue;
                const tw = c2d.measureText(text).width;
                const mx = (a.x + b.x) / 2;
                const my = (a.y + b.y) / 2;
                c2d.globalAlpha = 0.86;
                c2d.fillStyle = theme.bg;
                if (typeof c2d.roundRect === 'function') {
                  c2d.beginPath();
                  c2d.roundRect(mx - tw / 2 - 4, my - 9, tw + 8, 15, 4);
                  c2d.fill();
                } else {
                  c2d.fillRect(mx - tw / 2 - 4, my - 9, tw + 8, 15);
                }
                c2d.globalAlpha = 0.95;
                c2d.fillStyle = theme.muted;
                c2d.fillText(text, mx - tw / 2, my + 2);
              }
              c2d.globalAlpha = 1;

              for (let i = 0; i < ns.length; i++) {
                const n = ns[i];
                const p = pos[i];
                const isSelected = n.id === selected;
                const isHovered = i === hover;
                const dimmed = focusSet && !focusSet.has(n.id);
                const drawR = p.r * (0.86 + 0.14 * intro);
                c2d.globalAlpha = (dimmed ? 0.22 : (isSelected || isHovered ? 1 : 0.9)) * intro;
                c2d.beginPath();
                c2d.arc(p.x, p.y, drawR, 0, Math.PI * 2);
                c2d.fillStyle = nodeColor(n.type);
                c2d.fill();
                if (n.type === 'topic') {
                  c2d.lineWidth = Math.max(1, 1.4 * Math.min(1, view.k));
                  c2d.strokeStyle = 'rgba(200,255,255,.38)';
                  c2d.stroke();
                }
                if (isSelected || isHovered) {
                  c2d.globalAlpha = Math.max(0.25, intro);
                  c2d.beginPath();
                  c2d.arc(p.x, p.y, drawR + 3, 0, Math.PI * 2);
                  c2d.strokeStyle = theme.text;
                  c2d.lineWidth = isSelected ? 2 : 1.5;
                  c2d.stroke();
                }
              }
              c2d.globalAlpha = 1;

              const boxes = pos.map(p => ({ x: p.x - p.r - 1, y: p.y - p.r - 1, w: p.r * 2 + 2, h: p.r * 2 + 2 }));
              const labelBoxes = [];
              const intersects = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
              const order = [];
              for (let i = 0; i < ns.length; i++) if (!focusSet || focusSet.has(ns[i].id)) order.push(i);
              const rank = (i) => {
                const n = ns[i];
                if (n.id === selected) return 0;
                if (i === hover) return 1;
                if (n.type === 'topic') return 2;
                if (n.type === 'decision') return 3;
                if (n.type === 'event') return 4;
                return 5;
              };
              order.sort((a, b) => rank(a) - rank(b));
              const family = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
              for (const i of order) {
                const n = ns[i];
                const p = pos[i];
                const text = String(n.label ?? '').trim();
                if (!text) continue;
                const primary = n.id === selected || i === hover;
                const isTopic = n.type === 'topic';
                // Obsidian's text-fade threshold: leaf labels grow faint at
                // overview zoom and become solid when zoomed in (or focused).
                const zoomFade = (isTopic || primary || focusSet)
                  ? 1 : clamp((view.k - 0.62) / 0.35, 0, 1);
                if (!isTopic && !primary && !focusSet && zoomFade <= 0.02) continue;
                const fontSize = isTopic ? 12 : 11;
                c2d.font = `${isTopic ? 600 : 400} ${fontSize}px ${family}`;
                const clipped = text.length > 26 ? `${text.slice(0, 25)}…` : text;
                const tw = c2d.measureText(clipped).width;
                const w = Math.ceil(tw) + 8;
                const h = fontSize + 6;
                const gap = Math.max(4, 3 * Math.min(1.3, view.k));
                const candidates = [
                  { x: p.x + p.r + gap, y: p.y - h / 2 },
                  { x: p.x - p.r - gap - w, y: p.y - h / 2 },
                  { x: p.x - w / 2, y: p.y + p.r + gap },
                  { x: p.x - w / 2, y: p.y - p.r - gap - h },
                  // Diagonal positions give crowded clusters a few more ways
                  // to keep a label instead of dropping it.
                  { x: p.x + p.r * 0.6, y: p.y - p.r * 0.9 - h },
                  { x: p.x + p.r * 0.6, y: p.y + p.r * 0.9 },
                  { x: p.x - p.r * 0.6 - w, y: p.y - p.r * 0.9 - h },
                  { x: p.x - p.r * 0.6 - w, y: p.y + p.r * 0.9 },
                ];
                let box = null;
                for (const candidate of candidates) {
                  if (candidate.x < 2 || candidate.y < 2 || candidate.x + w > W - 2 || candidate.y + h > H - 2) continue;
                  const probe = { x: candidate.x, y: candidate.y, w, h };
                  let collides = false;
                  for (let j = 0; j < boxes.length; j++) {
                    if (j === i) continue;
                    if (intersects(probe, boxes[j])) { collides = true; break; }
                  }
                  if (!collides) {
                    for (const placed of labelBoxes) {
                      if (intersects(probe, placed)) { collides = true; break; }
                    }
                  }
                  if (!collides) { box = probe; break; }
                }
                if (!box && primary) {
                  const candidate = candidates[0];
                  box = {
                    x: Math.max(2, Math.min(W - w - 2, candidate.x)),
                    y: Math.max(2, Math.min(H - h - 2, candidate.y)),
                    w,
                    h,
                  };
                }
                if (!box) continue;
                labelBoxes.push(box);
                c2d.globalAlpha = 0.86 * zoomFade * intro;
                c2d.fillStyle = theme.bg;
                if (typeof c2d.roundRect === 'function') {
                  c2d.beginPath();
                  c2d.roundRect(box.x, box.y, box.w, box.h, 4);
                  c2d.fill();
                } else {
                  c2d.fillRect(box.x, box.y, box.w, box.h);
                }
                c2d.globalAlpha = zoomFade * intro;
                c2d.fillStyle = theme.text;
                c2d.textBaseline = 'middle';
                c2d.fillText(clipped, box.x + 4, box.y + box.h / 2 + 0.5);
              }
              c2d.textBaseline = 'alphabetic';
            };

            const localPoint = (event) => {
              const rect = cv.getBoundingClientRect();
              return { x: event.clientX - rect.left, y: event.clientY - rect.top };
            };
            const hitTest = (event) => {
              const point = localPoint(event);
              const gx = (point.x - view.x) / view.k;
              const gy = (point.y - view.y) / view.k;
              let best = -1;
              let bestDistance = Infinity;
              for (let i = sim.nodes.length - 1; i >= 0; i--) {
                const n = sim.nodes[i];
                const d = Math.hypot(n.x - gx, n.y - gy);
                if (d <= n.r + 6 / view.k && d < bestDistance) { best = i; bestDistance = d; }
              }
              return best;
            };
            const zoomAt = (mx, my, factor) => {
              const next = clamp(view.k * factor, 0.16, 5);
              if (Math.abs(next - view.k) < 0.0001) return;
              const ratio = next / view.k;
              view.x = mx - (mx - view.x) * ratio;
              view.y = my - (my - view.y) * ratio;
              view.k = next;
            };

            const frame = () => {
              raf = 0;
              if (disposed) return;
              if (sim.alpha > GRAPH_FORCE.alphaMin) {
                stepForceGraph(sim);
                rememberPositions();
                if (autoFit) fitView();
                draw();
                raf = requestAnimationFrame(frame);
              }
            };
            const reheat = (alpha) => {
              if (sim.alpha < alpha) sim.alpha = alpha;
              if (!raf) raf = requestAnimationFrame(frame);
            };

            const setHover = (next) => {
              if (hover === next) return;
              hover = next;
              cv.style.cursor = drag || pan ? 'grabbing' : next >= 0 ? 'pointer' : 'grab';
              if (!raf) draw();
            };
            const onPointerDown = (event) => {
              if (event.button !== 0) return;
              event.preventDefault();
              const point = localPoint(event);
              const hit = hitTest(event);
              autoFit = false;
              try { cv.setPointerCapture(event.pointerId); } catch { /* pointer capture is optional */ }
              if (hit >= 0) {
                const n = sim.nodes[hit];
                const gx = (point.x - view.x) / view.k;
                const gy = (point.y - view.y) / view.k;
                drag = {
                  pointerId: event.pointerId,
                  index: hit,
                  node: n,
                  offsetX: n.x - gx,
                  offsetY: n.y - gy,
                  startX: point.x,
                  startY: point.y,
                  moved: false,
                };
                n.fixed = true;
                n.vx = 0;
                n.vy = 0;
                hover = hit;
                cv.style.cursor = 'grabbing';
                reheat(0.32);
              } else {
                pan = {
                  pointerId: event.pointerId,
                  startX: point.x,
                  startY: point.y,
                  baseX: view.x,
                  baseY: view.y,
                  moved: false,
                };
                cv.style.cursor = 'grabbing';
              }
            };
            const onPointerMove = (event) => {
              if (drag && event.pointerId === drag.pointerId) {
                const point = localPoint(event);
                const gx = (point.x - view.x) / view.k;
                const gy = (point.y - view.y) / view.k;
                drag.node.x = gx + drag.offsetX;
                drag.node.y = gy + drag.offsetY;
                // Dragging a topic moves that cluster's slot too, so the whole
                // cluster follows instead of snapping back to the old slot.
                if (sim.clusterActive && sim.clusters) {
                  const cluster = sim.clusters[sim.clusterOf[drag.index]];
                  if (cluster && cluster.anchor === drag.index && cluster.slot) {
                    cluster.slot.x = drag.node.x;
                    cluster.slot.y = drag.node.y;
                  }
                }
                drag.moved = drag.moved || Math.hypot(point.x - drag.startX, point.y - drag.startY) > 3;
                reheat(0.32);
                return;
              }
              if (pan && event.pointerId === pan.pointerId) {
                const point = localPoint(event);
                view.x = pan.baseX + (point.x - pan.startX);
                view.y = pan.baseY + (point.y - pan.startY);
                pan.moved = pan.moved || Math.hypot(point.x - pan.startX, point.y - pan.startY) > 3;
                if (!raf) draw();
                return;
              }
              setHover(hitTest(event));
            };
            const finishPointer = (event, cancelled) => {
              if (drag && event.pointerId === drag.pointerId) {
                const finished = drag;
                drag = null;
                finished.node.fixed = false;
                finished.node.vx = 0;
                finished.node.vy = 0;
                try { cv.releasePointerCapture(event.pointerId); } catch { /* ignore */ }
                reheat(0.16);
                if (!cancelled && !finished.moved) propsRef.current.onSelect?.(finished.node);
              } else if (pan && event.pointerId === pan.pointerId) {
                pan = null;
                try { cv.releasePointerCapture(event.pointerId); } catch { /* ignore */ }
              }
              cv.style.cursor = hover >= 0 ? 'pointer' : 'grab';
              if (!raf) draw();
            };
            const onPointerUp = (event) => finishPointer(event, false);
            const onPointerCancel = (event) => finishPointer(event, true);
            const onPointerLeave = () => {
              if (!drag && !pan) setHover(-1);
            };
            const onDoubleClick = (event) => {
              if (hitTest(event) >= 0) return;
              autoFit = true;
              fitView();
              draw();
            };
            const onWheel = (event) => {
              event.preventDefault();
              const point = localPoint(event);
              const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? H : 1;
              const factor = Math.exp(-event.deltaY * unit * (event.ctrlKey ? 0.01 : 0.0014));
              autoFit = false;
              zoomAt(point.x, point.y, factor);
              if (!raf) draw();
            };

            const measure = () => {
              const rect = host.getBoundingClientRect();
              const width = Math.max(1, rect.width);
              const height = Math.max(1, rect.height);
              const ratio = window.devicePixelRatio || 1;
              if (width === W && height === H && ratio === dpr) return;
              const oldW = W;
              const oldH = H;
              W = width;
              H = height;
              dpr = ratio;
              cv.width = Math.floor(width * ratio);
              cv.height = Math.floor(height * ratio);
              cv.style.width = `${width}px`;
              cv.style.height = `${height}px`;
              if (!oldW || !oldH || autoFit) {
                fitView();
              } else {
                view.x += (width - oldW) / 2;
                view.y += (height - oldH) / 2;
              }
              readTheme();
              draw();
            };

            cv.style.cursor = 'grab';
            cv.addEventListener('pointerdown', onPointerDown);
            cv.addEventListener('pointermove', onPointerMove);
            cv.addEventListener('pointerup', onPointerUp);
            cv.addEventListener('pointercancel', onPointerCancel);
            cv.addEventListener('pointerleave', onPointerLeave);
            cv.addEventListener('dblclick', onDoubleClick);
            cv.addEventListener('wheel', onWheel, { passive: false });
            window.addEventListener('resize', measure);
            if (typeof ResizeObserver !== 'undefined') {
              observer = new ResizeObserver(measure);
              observer.observe(host);
            }
            measure();

            actionsRef.current = {
              zoomIn: () => { autoFit = false; zoomAt(W / 2, H / 2, 1.25); draw(); },
              zoomOut: () => { autoFit = false; zoomAt(W / 2, H / 2, 0.8); draw(); },
              fit: () => { autoFit = true; fitView(); draw(); },
              replayLayout: () => {
                // Nudge every node a little and let the same force model pull
                // it home again. This is the visible "settling" moment from
                // Obsidian, on demand and without changing any stored layout.
                autoFit = true;
                for (let i = 0; i < sim.nodes.length; i++) {
                  const n = sim.nodes[i];
                  const angle = i * 2.399963229728653;
                  const distance = 12 + (i % 5) * 3;
                  n.x += Math.cos(angle) * distance;
                  n.y += Math.sin(angle) * distance;
                  n.vx = 0;
                  n.vy = 0;
                }
                sim.alpha = Math.max(sim.alpha, 0.55);
                if (!raf) raf = requestAnimationFrame(frame);
              },
              redraw: () => { if (!raf) draw(); },
            };
            if (sim.alpha > GRAPH_FORCE.alphaMin) raf = requestAnimationFrame(frame);

            return () => {
              disposed = true;
              if (raf) cancelAnimationFrame(raf);
              if (observer) observer.disconnect();
              window.removeEventListener('resize', measure);
              cv.removeEventListener('pointerdown', onPointerDown);
              cv.removeEventListener('pointermove', onPointerMove);
              cv.removeEventListener('pointerup', onPointerUp);
              cv.removeEventListener('pointercancel', onPointerCancel);
              cv.removeEventListener('pointerleave', onPointerLeave);
              cv.removeEventListener('dblclick', onDoubleClick);
              cv.removeEventListener('wheel', onWheel);
              if (drag) drag.node.fixed = false;
              rememberPositions();
              actionsRef.current = null;
            };
          }, [scope, nodes, edges]);

          React.useEffect(() => {
            if (actionsRef.current) actionsRef.current.redraw();
          }, [selectedId]);

          return h('div', { className: 'tt-graph', ref: hostRef },
            h('canvas', { ref: canvasRef, role: 'img', 'aria-label': tr(t, 'graph') }),
            h('div', { className: 'tt-graph-tools' },
              h('button', {
                type: 'button',
                className: 'tt-graph-btn',
                title: tr(t, 'zoomOut'),
                'aria-label': tr(t, 'zoomOut'),
                onClick: () => actionsRef.current?.zoomOut(),
              }, '−'),
              h('button', {
                type: 'button',
                className: 'tt-graph-btn',
                title: tr(t, 'zoomIn'),
                'aria-label': tr(t, 'zoomIn'),
                onClick: () => actionsRef.current?.zoomIn(),
              }, '+'),
              h('button', {
                type: 'button',
                className: 'tt-graph-btn tt-graph-fit',
                title: tr(t, 'fitView'),
                'aria-label': tr(t, 'fitView'),
                onClick: () => actionsRef.current?.fit(),
              }, h('svg', {
                className: 'tt-icon',
                viewBox: '0 0 24 24',
                fill: 'none',
                stroke: 'currentColor',
                strokeWidth: 1.7,
                strokeLinecap: 'round',
                strokeLinejoin: 'round',
                'aria-hidden': true,
              }, h('path', { d: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5' }))),
              h('button', {
                type: 'button',
                className: 'tt-graph-btn',
                title: tr(t, 'replayLayout'),
                'aria-label': tr(t, 'replayLayout'),
                onClick: () => actionsRef.current?.replayLayout?.(),
              }, '↻'),
            ),
          );
        }

        function NodeDetails({ node, related, evidence, evidenceLoading, onSelect }) {
          if (!node) return h('div', { className: 'tt-muted' }, tr(t, 'noSelection'));
          const history = Array.isArray(node.history) ? node.history : [];
          const summaryText = String(node.summary ?? '').trim();
          const detailText = String(node.detail ?? '').trim();
          return h('div', null,
            h('div', { className: 'tt-node-head' },
              h('span', { className: `tt-type tt-type-${node.type}` }, typeLabel(t, node.type)),
              h('span', { className: 'tt-muted' }, node.id),
              h('span', { className: 'tt-muted' }, node.time || ''),
            ),
            h('h3', { className: 'tt-node-label' }, node.label || node.id),
            summaryText ? h('div', { className: 'tt-summary' }, summaryText) : null,
            detailText && detailText !== summaryText ? h('div', { className: 'tt-detail' },
              h('div', { className: 'tt-kicker' }, tr(t, 'detail')),
              h('div', null, detailText),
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

        function TimelineTab({ scope, onSelect, selectedId = null }) {
          const [nodes, setNodes] = React.useState([]);
          const [graphData, setGraphData] = React.useState(null);
          const [loading, setLoading] = React.useState(true);
          const [error, setError] = React.useState('');
          React.useEffect(() => {
            let alive = true;
            setLoading(true);
            api(`/api/graph?scope=${encodeURIComponent(scope)}`)
              .then(data => {
                if (!alive) return;
                setGraphData(data);
                setNodes((data.nodes ?? []).filter(n => n.type !== 'topic'));
                setError('');
              })
              .catch(err => { if (alive) setError(String(err?.message ?? err)); })
              .finally(() => { if (alive) setLoading(false); });
            return () => { alive = false; };
          }, [scope]);
          if (loading) return h('div', { className: 'tt-empty' }, tr(t, 'loading'));
          if (error) return h('div', { className: 'tt-empty tt-error' }, error);
          if (!nodes.length) return h('div', { className: 'tt-empty' }, tr(t, 'timelineEmpty'));

          const allNodes = graphData?.nodes ?? [];
          const byId = new Map(allNodes.map(n => [n.id, n]));
          const timeKey = (value) => String(value || '').trim() || '—';
          const topicIds = new Set(allNodes.filter(n => n.type === 'topic').map(n => n.id));
          const primaryTopic = new Map();
          for (const edge of graphData?.edges ?? []) {
            const a = byId.get(edge.s);
            const b = byId.get(edge.t);
            if (!a || !b) continue;
            let topicId = null;
            let childId = null;
            if (a.type === 'topic' && b.type !== 'topic') { topicId = a.id; childId = b.id; }
            else if (b.type === 'topic' && a.type !== 'topic') { topicId = b.id; childId = a.id; }
            if (topicId && childId && !primaryTopic.has(childId)) primaryTopic.set(childId, topicId);
          }

          const orderChildren = (list) => [...list].sort((a, b) =>
            timeKey(a.time).localeCompare(timeKey(b.time))
            || String(a.type).localeCompare(String(b.type))
            || String(a.label || '').localeCompare(String(b.label || '')));

          const groups = [];
          const assigned = new Set();
          const orderedTopics = allNodes
            .filter(n => n.type === 'topic')
            .sort((a, b) => timeKey(a.time).localeCompare(timeKey(b.time)) || String(a.label || '').localeCompare(String(b.label || '')));
          for (const topic of orderedTopics) {
            const children = nodes.filter(n => primaryTopic.get(n.id) === topic.id);
            if (!children.length) continue;
            children.forEach(n => assigned.add(n.id));
            groups.push({ topic, children: orderChildren(children) });
          }
          const orphans = nodes.filter(n => !assigned.has(n.id));
          if (orphans.length) {
            groups.push({
              topic: {
                id: '__unassigned__',
                type: 'topic',
                label: tr(t, 'timelineUnassigned'),
                time: timeKey(orphans[0].time),
              },
              children: orderChildren(orphans),
            });
          }

          const tickSet = new Set();
          for (const group of groups) {
            tickSet.add(timeKey(group.topic.time));
            for (const child of group.children) tickSet.add(timeKey(child.time));
          }
          const timeKeys = [...tickSet].sort((a, b) => {
            if (a === '—') return b === '—' ? 0 : 1;
            if (b === '—') return -1;
            return a.localeCompare(b);
          });
          const leftPad = 24;
          const tickStep = 60;
          const rightPad = 180;
          const chartWidth = Math.max(760, leftPad + timeKeys.length * tickStep + rightPad);
          const xFor = new Map(timeKeys.map((key, index) => [key, leftPad + index * tickStep + tickStep / 2]));
          const splitTime = (value) => {
            if (value === '—') return ['—', ''];
            const match = /^(\d{2}-\d{2})\s+(.+)$/.exec(value);
            return match ? [match[1], match[2]] : [value, ''];
          };
          const dayRuns = [];
          timeKeys.forEach((key, index) => {
            const match = /^(\d{2}-\d{2})\s/.exec(key);
            const day = match ? match[1] : '—';
            const last = dayRuns[dayRuns.length - 1];
            if (last && last.day === day) last.to = index;
            else dayRuns.push({ day, from: index, to: index });
          });
          const colorOf = (type) => type === 'topic' ? '#35e0d0'
            : type === 'decision' ? '#b58cff'
              : type === 'fact' ? '#ffc857'
                : type === 'event' ? '#5b8fff' : '#b58cff';

          // All topic roots live on one shared band right under the ruler.
          // Topic labels are shifted to nearby lanes when their columns are
          // close, so every topic still sits on that same band.
          const approxTextWidth = (text, size) => {
            let width = 0;
            for (const ch of String(text || '')) width += ch.charCodeAt(0) > 0x2e80 ? size : size * 0.56;
            return Math.max(12, width);
          };
          const childRow = 24;
          const groupGap = 18;
          const rootBandY = 118;
          const laneOffsets = [0, -26, 26, -52, 52, -78, 78, -104, 104];
          const rootDots = groups.map(group => {
            const x = xFor.get(timeKey(group.topic.time)) ?? leftPad;
            return { x: x - 9, y: rootBandY - 11, w: 18, h: 22 };
          });
          const placedLabelRects = [];
          const rectsOverlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
          const withLanes = groups.map((group, index) => {
            const rootX = xFor.get(timeKey(group.topic.time)) ?? leftPad;
            const text = group.topic.label || group.topic.id;
            const w = approxTextWidth(text, 13) + 10;
            let lane = laneOffsets[0];
            for (const candidate of laneOffsets) {
              const rect = { x: rootX + 12, y: rootBandY + candidate - 11, w, h: 22 };
              let blocked = false;
              for (let j = 0; j < rootDots.length; j++) {
                if (j !== index && rectsOverlap(rect, rootDots[j])) { blocked = true; break; }
              }
              if (!blocked) {
                for (const other of placedLabelRects) {
                  if (rectsOverlap(rect, other)) { blocked = true; break; }
                }
              }
              if (blocked) continue;
              lane = candidate;
              placedLabelRects.push(rect);
              break;
            }
            return { group, rootX, lane };
          });
          const maxPositiveLane = withLanes.reduce((max, item) => Math.max(max, item.lane), 0);
          let cursor = rootBandY + maxPositiveLane + 20;
          const laid = withLanes.map(item => {
            const group = item.group;
            const rootX = item.rootX;
            const children = group.children.map(child => {
              const y = cursor + childRow / 2;
              cursor += childRow;
              return { node: child, x: xFor.get(timeKey(child.time)) ?? leftPad, y };
            });
            // Children sharing a time share a column. Group them into blocks
            // so the drawing uses one trunk branch per time (a real tree),
            // instead of drawing 100+ separate curves from the topic root.
            const blocks = [];
            for (const child of children) {
              const block = blocks[blocks.length - 1];
              if (block && block.x === child.x) block.items.push(child);
              else blocks.push({ x: child.x, items: [child] });
            }
            cursor += groupGap;
            return { topic: group.topic, rootX, rootY: rootBandY, labelLane: item.lane, children, blocks };
          });
          const bodyHeight = Math.max(24, cursor - groupGap + 16);
          const laidByTopic = new Map(laid.map(group => [group.topic.id, group]));
          const topicLinks = [];
          const seenTopicLinks = new Set();
          for (const edge of graphData?.edges ?? []) {
            const a = byId.get(edge.s);
            const b = byId.get(edge.t);
            if (!a || !b || a.type !== 'topic' || b.type !== 'topic') continue;
            const from = laidByTopic.get(a.id);
            const to = laidByTopic.get(b.id);
            if (!from || !to) continue;
            const key = `${a.id}|${b.id}|${edge.rel ?? ''}`;
            if (seenTopicLinks.has(key)) continue;
            seenTopicLinks.add(key);
            topicLinks.push({ key, from, to, rel: edge.rel || '' });
          }

          return h('div', { className: 'tt-scroll tt-timeline-scroll' },
            h('div', { className: 'tt-timeline-meta' },
              tr(t, 'timelineCount', { n: nodes.length, m: laid.length }),
              ' · ',
              tr(t, 'timelineHint'),
            ),
            h('div', { className: 'tt-timeline-tree', style: { width: `${chartWidth}px` } },
              h('div', { className: 'tt-timeline-ruler' },
                dayRuns.map(run => h('div', {
                  key: `day-${run.day}-${run.from}`,
                  className: 'tt-timeline-dayband',
                  style: {
                    left: `${leftPad + run.from * tickStep}px`,
                    width: `${(run.to - run.from + 1) * tickStep}px`,
                  },
                }, run.day)),
                timeKeys.map(key => {
                  const parts = splitTime(key);
                  const x = xFor.get(key);
                  return h('div', { key, className: 'tt-timeline-tick', style: { left: `${x}px` } },
                    h('span', { className: 'tt-timeline-tick-time' }, parts[1] || parts[0]),
                  );
                }),
              ),
              h('div', { className: 'tt-timeline-body', style: { height: `${bodyHeight}px` } },
                h('svg', {
                  className: 'tt-timeline-lines',
                  width: chartWidth,
                  height: bodyHeight,
                  viewBox: `0 0 ${chartWidth} ${bodyHeight}`,
                  'aria-hidden': true,
                },
                  timeKeys.map(key => {
                    const x = xFor.get(key);
                    return h('line', {
                      key: `guide-${key}`,
                      className: 'tt-tl-guide',
                      x1: x, x2: x, y1: 0, y2: bodyHeight,
                    });
                  }),
                  topicLinks.map(link => h('line', {
                    key: `topic-link-${link.key}`,
                    className: 'tt-tl-topic-link',
                    x1: link.from.rootX, y1: link.from.rootY,
                    x2: link.to.rootX, y2: link.to.rootY,
                  }, h('title', null, `${link.from.topic.label || link.from.topic.id} ⇄ ${link.to.topic.label || link.to.topic.id}${link.rel ? ` (${link.rel})` : ''}`))),
                  laid.map((group, gi) => {
                    const paths = [];
                    const lastBlock = group.blocks[group.blocks.length - 1];
                    if (lastBlock) {
                      paths.push(h('path', {
                        key: `trunk-${gi}`,
                        className: 'tt-tl-trunk',
                        d: `M ${group.rootX} ${group.rootY} V ${lastBlock.items[0].y}`,
                      }));
                    }
                    for (let bi = 0; bi < group.blocks.length; bi++) {
                      const block = group.blocks[bi];
                      const first = block.items[0];
                      const last = block.items[block.items.length - 1];
                      if (block.x !== group.rootX) {
                        paths.push(h('path', {
                          key: `arm-${gi}-${bi}`,
                          className: 'tt-tl-branch',
                          d: `M ${group.rootX} ${first.y} H ${block.x}`,
                        }));
                      }
                      if (last.y > first.y) {
                        paths.push(h('path', {
                          key: `twig-${gi}-${bi}`,
                          className: 'tt-tl-branch',
                          d: `M ${block.x} ${first.y} V ${last.y}`,
                        }));
                      }
                    }
                    return h(React.Fragment, { key: `branches-${gi}` },
                      h('line', {
                        className: 'tt-tl-stem',
                        x1: group.rootX, x2: group.rootX, y1: 0, y2: group.rootY,
                      }),
                      paths,
                    );
                  }),
                ),
                laid.map((group, gi) => h(React.Fragment, { key: `group-${gi}` },
                  h('button', {
                    type: 'button',
                    className: `tt-tl-node tt-tl-root${selectedId === group.topic.id ? ' tt-tl-on' : ''}`,
                    style: { left: `${group.rootX}px`, top: `${group.rootY}px` },
                    title: `${typeLabel(t, group.topic.type)} · ${group.topic.label || group.topic.id} · ${group.topic.time || ''}`,
                    onClick: () => onSelect(group.topic),
                  },
                    h('span', { className: 'tt-tl-dot', style: { background: colorOf('topic') } }),
                    h('span', {
                      className: 'tt-tl-label',
                      style: { transform: `translateY(${group.labelLane}px)` },
                    }, group.topic.label || group.topic.id),
                  ),
                  group.children.map((child, ci) => h('button', {
                    key: `child-${gi}-${ci}`,
                    type: 'button',
                    className: `tt-tl-node tt-tl-leaf${selectedId === child.node.id ? ' tt-tl-on' : ''}`,
                    style: { left: `${child.x}px`, top: `${child.y}px` },
                    title: `${typeLabel(t, child.node.type)} · ${child.node.label || child.node.id} · ${child.node.time || ''}`,
                    onClick: () => onSelect(child.node),
                  },
                    h('span', { className: 'tt-tl-dot', style: { background: colorOf(child.node.type) } }),
                    h('span', { className: 'tt-tl-label' }, child.node.label || child.node.id),
                    h('span', { className: 'tt-tl-type' }, typeLabel(t, child.node.type)),
                  )),
                )),
              ),
            ),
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

        function TopicPanel({ sessionId = null } = {}) {
          const embedded = Boolean(sessionId);
          const [scopes, setScopes] = React.useState([]);
          const [pickedScope, setPickedScope] = React.useState('');
          // In the conversation tab the scope is fixed to the session in view.
          // In the sidebar page the same component still has its scope picker.
          const scope = sessionId ? `dsh:${sessionId}` : pickedScope;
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
          const [detailsOpen, setDetailsOpen] = React.useState(() => {
            try { return window.localStorage.getItem('dsh-topic-threads:details') !== 'hidden'; } catch { return true; }
          });

          React.useEffect(() => {
            try { window.localStorage.setItem('dsh-topic-threads:details', detailsOpen ? 'shown' : 'hidden'); } catch { /* localStorage is optional */ }
          }, [detailsOpen]);

          React.useEffect(() => {
            let alive = true;
            setScopesLoading(true);
            api('/api/scopes')
              .then(data => {
                if (!alive) return;
                const list = data.scopes ?? [];
                setScopes(list);
                if (!sessionId) setPickedScope(prev => (prev && list.some(s => s.scope === prev)) ? prev : (list[0]?.scope ?? ''));
                setError('');
              })
              .catch(err => { if (alive) setError(String(err?.message ?? err)); })
              .finally(() => { if (alive) setScopesLoading(false); });
            return () => { alive = false; };
          }, [refreshKey, sessionId]);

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
            setDetailsOpen(true);
          };
          // Timeline keeps the timeline open: selecting a node only opens the
          // right-hand details panel, so its scroll position and context stay.
          const selectTimelineNode = (node) => {
            if (!node) return;
            setSelectedId(node.id);
            setDetailsOpen(true);
          };
          const iconAttrs = {
            className: 'tt-icon',
            viewBox: '0 0 24 24',
            fill: 'none',
            stroke: 'currentColor',
            strokeWidth: 1.7,
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
            'aria-hidden': true,
          };
          const detailsToggle = h('button', {
            type: 'button',
            className: 'tt-details-toggle',
            onClick: () => setDetailsOpen(open => !open),
            title: tr(t, detailsOpen ? 'hideDetails' : 'showDetails'),
            'aria-label': tr(t, detailsOpen ? 'hideDetails' : 'showDetails'),
            'aria-expanded': detailsOpen,
          }, detailsOpen
            ? h('svg', iconAttrs,
              h('path', { d: 'M3 3l18 18' }),
              h('path', { d: 'M10.6 6.1A10.4 10.4 0 0 0 12 6c6.2 0 9.8 6 9.8 6a17.6 17.6 0 0 1-3.1 3.7M6.7 7A16.9 16.9 0 0 0 2.2 12s3.6 6 9.8 6c1.5 0 2.9-.4 4.2-.9' }),
              h('path', { d: 'M9.9 9.9a3 3 0 0 0 4.2 4.2' }),
            )
            : h('svg', iconAttrs,
              h('path', { d: 'M2.2 12s3.6-6 9.8-6 9.8 6 9.8 6-3.6 6-9.8 6-9.8-6-9.8-6Z' }),
              h('circle', { cx: 12, cy: 12, r: 2.8 }),
            ));
          const detailsFor = (select) => detailsOpen ? h('aside', { className: 'tt-details' },
            h('div', { className: 'tt-details-head' },
              h('span', { className: 'tt-details-title' }, tr(t, 'details')),
            ),
            graph?.truncated ? h('div', { className: 'tt-note' }, tr(t, 'truncated', { n: nodes.length })) : null,
            h(NodeDetails, { node: selected, related, evidence, evidenceLoading, onSelect: select }),
          ) : null;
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
                  h(GraphCanvas, { key: scope, scope, nodes, edges, selectedId, onSelect: selectNode }),
                  h('div', { className: 'tt-legend' },
                    h('span', null, h('i', { style: { background: '#35e0d0' } }), typeLabel(t, 'topic')),
                    h('span', null, h('i', { style: { background: '#5b8fff' } }), typeLabel(t, 'event')),
                    h('span', null, h('i', { style: { background: '#ffc857' } }), typeLabel(t, 'fact')),
                    h('span', null, h('i', { style: { background: '#b58cff' } }), typeLabel(t, 'decision')),
                  ),
                  detailsToggle,
                ),
                detailsFor(selectNode),
              );
            }
          } else if (tab === 'timeline') {
            body = scope
              ? h('div', { className: 'tt-graph-layout' },
                h('div', { className: 'tt-timeline-pane' },
                  h(TimelineTab, { scope, onSelect: selectTimelineNode, selectedId }),
                  detailsToggle,
                ),
                detailsFor(selectTimelineNode),
              )
              : h('div', { className: 'tt-empty' }, tr(t, 'empty'));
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
          return h('div', { className: embedded ? 'tt-root tt-embedded' : 'tt-root' },
            h(Styles),
            sessionId ? null : h('header', { className: 'tt-header' },
              h('div', null,
                h('div', { className: 'tt-title' }, tr(t, 'title')),
                h('div', { className: 'tt-sub' }, tr(t, 'subtitle')),
              ),
              h('div', { className: 'tt-controls' },
                sessionId
                  ? h('span', { className: 'tt-current-scope' },
                    scopes.find(s => s.scope === scope)?.label || tr(t, 'currentConversation'))
                  : h('select', {
                    className: 'tt-select',
                    value: scope,
                    onChange: event => {
                      const nextScope = event.target.value;
                      if (nextScope === scope) return;
                      // Clear the old graph in the same render: otherwise the new
                      // scope briefly mounts GraphCanvas with the old scope's
                      // nodes and their positions pollute this scope's layout seed.
                      setGraph(null);
                      setGraphLoading(true);
                      setSelectedId(null);
                      setEvidence(null);
                      setPickedScope(nextScope);
                    },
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
              sessionId ? h('button', { className: 'tt-tab tt-tab-refresh', onClick: refresh }, tr(t, 'refresh')) : null,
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

        function ConversationTopicView({ sessionId }) {
          return h('div', { className: 'tt-conversation-view', 'data-conversation-composer-overlay': '' },
            // Remount on session switch: graph state belongs to one scope and
            // must never seed the next session's layout.
            h(TopicPanel, { key: sessionId, sessionId }),
          );
        }

        ctx.slots.inject('conversation.view', () => ctx.slots.register({
          name: 'conversation.view',
          id: 'topic-threads',
          order: 30,
          label: () => tr(t, 'conversationTab'),
          locale: NS,
        }, ConversationTopicView));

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
