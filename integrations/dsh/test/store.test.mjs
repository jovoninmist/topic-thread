import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { Store } from '@topic-thread/core/store.js';
import { DEMO_GRAPH, tempDb } from './helpers.mjs';

test('store: import, load, stats, search, timeline, neighbors, evidence', () => {
  const tmp = tempDb();
  const store = new Store(tmp.file);
  try {
    const result = store.importGraph('scope:a', DEMO_GRAPH);
    assert.deepEqual(result, { nodes: 5, edges: 4 });
    const stats = store.stats('scope:a');
    assert.equal(stats.nodes, 5);
    assert.equal(stats.edges, 4);
    assert.equal(stats.by_type.topic, 2);

    const graph = store.loadGraph('scope:a');
    assert.equal(graph.nodes.length, 5);
    assert.deepEqual(graph.nodes.find(n => n.id === 'T1').history, []);
    assert.equal(graph.edges.find(e => e.s === 'T1').rel, '支撑');

    assert.equal(store.search('scope:a', '公网 IP', 10)[0].id, 'F1');
    assert.deepEqual(store.timeline('scope:a', { date: '12-21' }).map(n => n.id), ['F2']);
    assert.deepEqual(store.neighbors('scope:a', 'T1', 1).neighbors.map(n => n.id).sort(), ['E1', 'F1', 'T2']);

    store.saveMessages('scope:a', [
      { role: 'human', text: '路由器端口映射能打通吗', tm: '12-23 14:00' },
      { role: 'ai', text: '可以，外网 18080 到内网 8080', tm: '12-23 14:01' },
    ]);
    const ev = store.evidence('scope:a', 'E1');
    assert.equal(ev.found, 1);
    assert.equal(ev.messages[0].text, '路由器端口映射能打通吗');
    assert.equal(store.loadMessages('scope:a').length, 2);
    assert.equal(store.getScopes().find(s => s.scope === 'scope:a').messages, 2);
    assert.equal(store.getScopes().find(s => s.scope === 'scope:a').label, '路由器端口映射能打通吗');
  } finally {
    store.close();
    tmp.cleanup();
  }
});

test('store: epoch-zero fallback timestamps are repaired from created_at on reopen', () => {
  const tmp = tempDb();
  const store = new Store(tmp.file);
  const createdAt = 1798180424000;
  const pad = value => String(value).padStart(2, '0');
  const stamp = ms => {
    const d = new Date(ms);
    return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  // The broken value is formatted from epoch 0 in the runner's own timezone
  // (01-01 08:00 in Asia/Shanghai, 01-01 00:00 in UTC); derive it instead of
  // hard-coding one zone.
  const epochTm = stamp(0);
  try {
    store.appendMessages('s', [{ role: 'human', text: '继续', tm: epochTm, created_at: createdAt }]);
  } finally {
    store.close();
  }
  const reopened = new Store(tmp.file);
  try {
    const msg = reopened.loadMessages('s')[0];
    assert.notEqual(msg.tm, epochTm);
    assert.equal(msg.tm, stamp(createdAt));
    assert.match(msg.tm, /^\d{2}-\d{2} \d{2}:\d{2}$/);
  } finally {
    reopened.close();
    tmp.cleanup();
  }
});

test('store: a generic follow-up label is displayed as the topic label', () => {
  const tmp = tempDb();
  const store = new Store(tmp.file);
  try {
    store.importGraph('s', { nodes: [{ id: 'T1', type: 'topic', label: '邮箱发票复查与账本', summary: 's', time: '12-25' }], edges: [] });
    store.setMeta('label:s', '继续');
    assert.equal(store.getScopes().find(x => x.scope === 's').label, '邮箱发票复查与账本');
    assert.equal(store.labelOf('s'), '邮箱发票复查与账本');
  } finally {
    store.close();
    tmp.cleanup();
  }
});

test('store: appendMessages dedupes by src_id', () => {
  const tmp = tempDb();
  const store = new Store(tmp.file);
  try {
    const a = store.appendMessages('s', [
      { role: 'human', text: 'u1', tm: '12-01', src_id: 'u1' },
      { role: 'ai', text: 'a1', tm: '12-01', src_id: 'a1' },
    ]);
    const b = store.appendMessages('s', [
      { role: 'human', text: 'u1', tm: '12-01', src_id: 'u1' },
      { role: 'ai', text: 'a1', tm: '12-01', src_id: 'a1' },
    ]);
    assert.deepEqual(a, [1, 2]);
    assert.deepEqual(b, [1, 2]);
    assert.equal(store.loadMessages('s').length, 2);
  } finally {
    store.close();
    tmp.cleanup();
  }
});

test('store: old topic-threads schema migrates and imports a scope', () => {
  const tmp = tempDb();
  const oldFile = `${tmp.dir}/old.db`;
  const old = new DatabaseSync(oldFile);
  old.exec(`
    CREATE TABLE nodes(scope TEXT NOT NULL,id TEXT NOT NULL,type TEXT NOT NULL,label TEXT NOT NULL,summary TEXT DEFAULT '',detail TEXT DEFAULT '',time TEXT DEFAULT '',ev TEXT DEFAULT '',PRIMARY KEY(scope,id));
    CREATE TABLE edges(scope TEXT NOT NULL,src TEXT NOT NULL,dst TEXT NOT NULL,rel TEXT NOT NULL,ev TEXT DEFAULT '',PRIMARY KEY(scope,src,dst,rel));
    CREATE TABLE messages(scope TEXT NOT NULL,idx INTEGER NOT NULL,role TEXT DEFAULT '',tm TEXT DEFAULT '',text TEXT DEFAULT '',PRIMARY KEY(scope,idx));
    CREATE TABLE meta(k TEXT PRIMARY KEY,v TEXT);
    INSERT INTO nodes(scope,id,type,label,summary,detail,time,ev) VALUES ('chat:old','T1','topic','旧话题','旧摘要','','12-01','');
    INSERT INTO nodes(scope,id,type,label,summary,detail,time,ev) VALUES ('chat:old','F1','fact','旧事实','细节','','12-01','#1');
    INSERT INTO edges(scope,src,dst,rel,ev) VALUES ('chat:old','F1','T1','属于','#1');
    INSERT INTO messages(scope,idx,role,tm,text) VALUES ('chat:old',1,'human','12-01 10:00','这是旧消息');
    INSERT INTO meta(k,v) VALUES ('label:chat:old','旧会话');
  `);
  old.close();

  const migrated = new Store(oldFile);
  try {
    const graph = migrated.loadGraph('chat:old');
    assert.equal(graph.nodes.length, 2);
    assert.equal(graph.nodes.find(n => n.id === 'T1').history.length, 0);
    assert.equal(migrated.evidence('chat:old', 'F1').messages[0].text, '这是旧消息');
    assert.equal(migrated.getScopes().find(s => s.scope === 'chat:old').label, '旧会话');
  } finally {
    migrated.close();
  }

  const target = new Store(tmp.file);
  try {
    const result = target.importScopeFromExternalDb(oldFile, 'chat:old', 'dsh:target');
    assert.equal(result.nodes, 2);
    assert.equal(result.edges, 1);
    assert.equal(result.messages, 1);
    assert.equal(target.loadGraph('dsh:target').nodes.length, 2);
    assert.equal(target.getNode('dsh:target', 'F1').history.length, 0);
    assert.equal(target.loadMessages('dsh:target')[0].text, '这是旧消息');
    assert.throws(() => target.importScopeFromExternalDb(oldFile, 'chat:old', 'dsh:target'), /already has memory/);
    const replaced = target.importScopeFromExternalDb(oldFile, 'chat:old', 'dsh:target', { replace: true });
    assert.equal(replaced.nodes, 2);
  } finally {
    target.close();
    tmp.cleanup();
  }
});

test('store: empty graph protection and replaceScope', () => {
  const tmp = tempDb();
  const store = new Store(tmp.file);
  try {
    store.importGraph('s', DEMO_GRAPH);
    assert.throws(() => store.importGraph('s', { nodes: [], edges: [] }), /empty graph/);
    assert.equal(store.loadGraph('s').nodes.length, 5);
    const graph = { nodes: [{ id: 'T1', type: 'topic', label: '新话题', summary: '新摘要', time: '12-02' }], edges: [] };
    const result = store.replaceScope('s', graph, [{ role: 'human', text: '新消息', tm: '12-02' }], { label: '新会话' });
    assert.equal(result.nodes, 1);
    assert.equal(store.loadMessages('s').length, 1);
    assert.equal(store.labelOf('s'), '新会话');
    store.deleteScope('s', 'sid');
    assert.equal(store.loadGraph('s').nodes.length, 0);
  } finally {
    store.close();
    tmp.cleanup();
  }
});

test('store: lastJudgeError clears after a later successful judge', () => {
  const tmp = tempDb();
  const store = new Store(tmp.file);
  try {
    store.claimTurn('sid', 1);
    store.finishTurn('sid', 1, 'failed', 'DSH LLM returned empty text', 'm');
    assert.equal(store.lastJudgeError('dsh:sid')?.turn, 1);
    assert.match(store.lastJudgeError('dsh:sid')?.error ?? '', /empty text/);

    store.claimTurn('sid', 2);
    store.finishTurn('sid', 2, 'done', null, 'm');
    assert.equal(store.lastJudgeError('dsh:sid'), null);

    store.claimTurn('sid', 3);
    store.finishTurn('sid', 3, 'failed', 'boom', 'm');
    assert.equal(store.lastJudgeError('dsh:sid')?.turn, 3);
    assert.equal(store.lastJudgeError('dsh:sid')?.error, 'boom');
  } finally {
    store.close();
    tmp.cleanup();
  }
});
