import test from 'node:test';
import assert from 'node:assert/strict';

let captured = null;
globalThis.window = {
  __ModuleLoader__: {
    load(definition) { captured = definition; },
  },
};
await import('../client.js');
assert.ok(captured);
assert.equal(captured.id, 'dsh-topic-threads');

const fakeReact = {
  createElement: (...args) => ({ type: args[0], props: args[1], children: args.slice(2) }),
};
const mod = captured.factory((name) => {
  if (name === 'react') return fakeReact;
  throw new Error(`unexpected require: ${name}`);
});

test('client: registers sidebar, conversation tab, main page, and plugin row config', () => {
  assert.deepEqual(mod.inject, ['slots', 'locale']);

  const registrations = [];
  let registeredNamespace = null;
  const fakeT = (key) => key;
  const ctx = {
    effect(fn) { return fn(); },
    locale: {
      register(namespace) { registeredNamespace = namespace; return () => {}; },
      bind() { return fakeT; },
    },
    slots: {
      inject(_owner, callback) { return callback(); },
      register(spec, component) { registrations.push({ spec, component }); return () => {}; },
    },
  };
  mod.apply(ctx);
  assert.equal(registeredNamespace, 'topicThreads');
  assert.equal(registrations.length, 4);

  const sidebar = registrations.find(r => r.spec.name === 'sidebar.panellist');
  const conversation = registrations.find(r => r.spec.name === 'conversation.view');
  const main = registrations.find(r => r.spec.name === 'main');
  const rowConfig = registrations.find(r => r.spec.name === 'plugins.row.config');
  assert.ok(sidebar);
  assert.ok(conversation);
  assert.ok(main);
  assert.ok(rowConfig);
  assert.equal(conversation.spec.id, 'topic-threads');
  assert.equal(conversation.spec.order, 30);
  assert.equal(conversation.spec.label(), 'conversationTab');
  assert.equal(typeof conversation.component, 'function');
  assert.equal(sidebar.spec.id, 'topic-threads');
  assert.equal(main.spec.key, 'topic-threads');
  assert.equal(rowConfig.spec.key, 'dsh-topic-threads#topic-threads');
  assert.equal(rowConfig.component({ view: 'summary' }), 'summaryShort');

  const icon = sidebar.component({ size: 18, active: true });
  assert.equal(icon.type, 'svg');
});

test('client: force layout repels nodes, pulls links, and avoids overlap', () => {
  const nodes = [
    { id: 'T1', type: 'topic', label: '话题一' },
    { id: 'T2', type: 'topic', label: '话题二' },
  ];
  const edges = [];
  for (let i = 0; i < 12; i++) {
    const id = `N${i}`;
    nodes.push({ id, type: i % 2 ? 'decision' : 'fact', label: `节点 ${i}` });
    edges.push({ s: id, t: i % 3 === 0 ? 'T2' : 'T1', rel: '属于' });
  }
  const { createForceGraph, stepForceGraph, graphNodeRadius, GRAPH_FORCE } = mod.__test;
  assert.ok(createForceGraph);
  assert.ok(stepForceGraph);
  assert.ok(graphNodeRadius('topic', 8) > graphNodeRadius('fact', 1));

  const sim = createForceGraph(nodes, edges);
  assert.equal(sim.nodes.length, nodes.length);
  assert.equal(sim.links.length, edges.length);
  assert.equal(sim.alpha, 1);
  for (let i = 0; i < 800 && sim.alpha > GRAPH_FORCE.alphaMin; i++) stepForceGraph(sim);
  assert.ok(sim.alpha <= GRAPH_FORCE.alphaMin);
  assert.ok(sim.ticks > 10);

  for (const n of sim.nodes) {
    assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y));
  }
  for (let i = 0; i < sim.nodes.length; i++) {
    for (let j = i + 1; j < sim.nodes.length; j++) {
      const a = sim.nodes[i];
      const b = sim.nodes[j];
      assert.ok(
        Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r,
        `nodes overlap after settling: ${a.id} / ${b.id}`,
      );
    }
  }

  const linked = new Set(sim.links.map(l => `${Math.min(l.s, l.t)}:${Math.max(l.s, l.t)}`));
  let linkSum = 0;
  let linkCount = 0;
  let otherSum = 0;
  let otherCount = 0;
  for (let i = 0; i < sim.nodes.length; i++) {
    for (let j = i + 1; j < sim.nodes.length; j++) {
      const d = Math.hypot(sim.nodes[i].x - sim.nodes[j].x, sim.nodes[i].y - sim.nodes[j].y);
      if (linked.has(`${i}:${j}`)) { linkSum += d; linkCount += 1; }
      else { otherSum += d; otherCount += 1; }
    }
  }
  assert.ok(linkSum / linkCount < otherSum / otherCount);
});

test('client: cluster layout packs topic clusters apart', () => {
  const nodes = [
    { id: 'T1', type: 'topic', label: '话题一' },
    { id: 'T2', type: 'topic', label: '话题二' },
  ];
  const edges = [];
  for (let i = 0; i < 12; i++) {
    const id = `N${i}`;
    nodes.push({ id, type: i % 2 ? 'decision' : 'fact', label: `节点 ${i}` });
    edges.push({ s: id, t: i % 3 === 0 ? 'T2' : 'T1', rel: '属于' });
  }
  const { createForceGraph, prepareForceGraph, stepForceGraph, GRAPH_FORCE } = mod.__test;
  const sim = createForceGraph(nodes, edges);
  assert.equal(sim.clusters.length, 2);
  assert.equal(sim.clusterActive, false);

  assert.equal(prepareForceGraph(sim), true);
  assert.equal(sim.clusterActive, true);
  assert.ok(sim.alpha <= GRAPH_FORCE.alphaMin);
  for (const cluster of sim.clusters) {
    assert.ok(cluster.slot);
    assert.ok(Number.isFinite(cluster.slot.x) && Number.isFinite(cluster.slot.y));
    assert.equal(sim.nodes[cluster.anchor].type, 'topic');
  }

  for (let i = 0; i < sim.nodes.length; i++) {
    for (let j = i + 1; j < sim.nodes.length; j++) {
      const a = sim.nodes[i];
      const b = sim.nodes[j];
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r, `cluster nodes overlap: ${a.id} / ${b.id}`);
    }
  }

  let intra = 0;
  let intraCount = 0;
  let inter = 0;
  let interCount = 0;
  for (let i = 0; i < sim.nodes.length; i++) {
    for (let j = i + 1; j < sim.nodes.length; j++) {
      const d = Math.hypot(sim.nodes[i].x - sim.nodes[j].x, sim.nodes[i].y - sim.nodes[j].y);
      if (sim.clusterOf[i] === sim.clusterOf[j]) { intra += d; intraCount += 1; }
      else { inter += d; interCount += 1; }
    }
  }
  assert.ok(inter / interCount > (intra / intraCount) * 1.5, 'clusters should be further apart than their members');

  // A single cluster keeps the ordinary force layout (no packing).
  const one = createForceGraph(
    [{ id: 'T', type: 'topic', label: '话题' }, { id: 'F', type: 'fact', label: '事实' }],
    [{ s: 'F', t: 'T', rel: '属于' }],
  );
  assert.equal(prepareForceGraph(one), false);
  stepForceGraph(one);
  assert.equal(one.clusterActive, false);
});

test('client: a large two-cluster graph has to settle before it is accepted', () => {
  // Mirrors the 125-node "三台电脑的分工与协作方案" shape that exposed a bug:
  // stopping cooling at a fixed low tick count left coordinates around 1e16
  // and the real canvas rendered nothing.
  const nodes = [
    { id: 'T1', type: 'topic', label: '大话题' },
    { id: 'T2', type: 'topic', label: '小话题' },
  ];
  const edges = [];
  for (let i = 0; i < 113; i++) {
    const id = `A${i}`;
    nodes.push({ id, type: i % 2 ? 'decision' : 'fact', label: `大节点 ${i}` });
    edges.push({ s: id, t: 'T1', rel: '属于' });
  }
  for (let i = 0; i < 10; i++) {
    const id = `B${i}`;
    nodes.push({ id, type: 'fact', label: `小节点 ${i}` });
    edges.push({ s: id, t: 'T2', rel: '属于' });
  }
  const { createForceGraph, prepareForceGraph, GRAPH_FORCE } = mod.__test;
  const sim = createForceGraph(nodes, edges);
  assert.equal(sim.clusters.length, 2);
  assert.equal(prepareForceGraph(sim), true);
  assert.ok(sim.alpha <= GRAPH_FORCE.alphaMin);

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const n of sim.nodes) {
    assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y));
    minX = Math.min(minX, n.x);
    maxX = Math.max(maxX, n.x);
    minY = Math.min(minY, n.y);
    maxY = Math.max(maxY, n.y);
  }
  assert.ok(Math.max(maxX - minX, maxY - minY) < 50000, 'settled layout must not explode');
  for (let i = 0; i < sim.nodes.length; i++) {
    for (let j = i + 1; j < sim.nodes.length; j++) {
      const a = sim.nodes[i];
      const b = sim.nodes[j];
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r, `large cluster nodes overlap: ${a.id} / ${b.id}`);
    }
  }
});

test('client: a 182-node three-cluster graph with a dominant cluster still settles', () => {
  // Mirrors the "阿呆工作复盘" scope: topics with 137 / 37 / 5 children. On the
  // old forces the 137-link topic anchor reached an initial speed of ~4000
  // px/tick, the layout blew up to 1e20 and the canvas went blank.
  const topics = ['T1', 'T2', 'T3'];
  const counts = [137, 37, 5];
  const nodes = [];
  const edges = [];
  let index = 0;
  for (let c = 0; c < topics.length; c++) {
    for (let i = 0; i < counts[c]; i++) {
      const id = `N${index}`;
      nodes.push({ id, type: index % 2 ? 'decision' : 'fact', label: `节点 ${index}` });
      edges.push({ s: id, t: topics[c], rel: '属于' });
      index += 1;
    }
  }
  for (const topic of topics) nodes.push({ id: topic, type: 'topic', label: topic });

  const { createForceGraph, prepareForceGraph, GRAPH_FORCE } = mod.__test;
  assert.ok(GRAPH_FORCE.maxSpeed > 0);
  const sim = createForceGraph(nodes, edges);
  assert.deepEqual(sim.clusters.map(c => c.members.length).sort((a, b) => b - a), [138, 38, 6]);
  assert.equal(prepareForceGraph(sim), true);
  assert.ok(sim.alpha <= GRAPH_FORCE.alphaMin);

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const n of sim.nodes) {
    assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y));
    minX = Math.min(minX, n.x);
    maxX = Math.max(maxX, n.x);
    minY = Math.min(minY, n.y);
    maxY = Math.max(maxY, n.y);
  }
  assert.ok(Math.max(maxX - minX, maxY - minY) < 50000, 'settled layout must not explode');
  for (let i = 0; i < sim.nodes.length; i++) {
    for (let j = i + 1; j < sim.nodes.length; j++) {
      const a = sim.nodes[i];
      const b = sim.nodes[j];
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r, `three-cluster nodes overlap: ${a.id} / ${b.id}`);
    }
  }
});

test('client: a fixed node stays in place while the graph settles around it', () => {
  const nodes = [
    { id: 'T1', type: 'topic', label: '话题' },
    { id: 'F1', type: 'fact', label: '事实一' },
    { id: 'F2', type: 'fact', label: '事实二' },
    { id: 'D1', type: 'decision', label: '决定' },
  ];
  const edges = [
    { s: 'F1', t: 'T1', rel: '属于' },
    { s: 'F2', t: 'T1', rel: '属于' },
    { s: 'D1', t: 'T1', rel: '属于' },
  ];
  const { createForceGraph, stepForceGraph } = mod.__test;
  const sim = createForceGraph(nodes, edges);
  const pinned = sim.nodes[0];
  pinned.fixed = true;
  pinned.x = 123;
  pinned.y = -45;
  for (let i = 0; i < 30; i++) stepForceGraph(sim);
  assert.equal(pinned.x, 123);
  assert.equal(pinned.y, -45);
  for (const n of sim.nodes) assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y));
});
