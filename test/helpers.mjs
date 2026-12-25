import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export function tempDb() {
  const dir = mkdtempSync(join(tmpdir(), 'tt-plugin-test-'));
  return {
    dir,
    file: join(dir, 'graph.db'),
    cleanup: () => { try { rmSync(dir, { recursive: true, force: true }); } catch { /* ignore */ } },
  };
}

export function waitFor(predicate, timeoutMs = 3000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      try {
        if (predicate()) { resolve(true); return; }
      } catch { /* keep waiting */ }
      if (Date.now() - started > timeoutMs) { reject(new Error('waitFor timed out')); return; }
      setTimeout(tick, 20);
    };
    tick();
  });
}

export const DEMO_GRAPH = {
  nodes: [
    { id: 'T1', type: 'topic', label: '外网接入', summary: '端口映射与 DDNS', time: '12-23' },
    { id: 'E1', type: 'event', label: '映射生效', summary: '外网 18080 到 8080 打通', time: '12-23', detail: '12-23 14:05 网络通了', ev: '#1' },
    { id: 'F1', type: 'fact', label: '公网 IP', summary: '203.0.113.7', time: '12-23', detail: '203.0.113.7', ev: '#1' },
    { id: 'T2', type: 'topic', label: '素材库', summary: '微盘素材库与索引', time: '12-21' },
    { id: 'F2', type: 'fact', label: '素材库目录', summary: '素材库/产品素材库', time: '12-21', detail: '产品素材库' },
  ],
  edges: [
    { s: 'E1', t: 'T1', rel: '属于' },
    { s: 'F1', t: 'T1', rel: '属于' },
    { s: 'F2', t: 'T2', rel: '属于' },
    { s: 'T1', t: 'T2', rel: '支撑' },
  ],
};
