/** Shared protocol constants for every Topic Thread host adapter. */

export const CARD_HEADER = '【历史话题卡｜自动检索，可能不相关，可忽略】';
export const CARD_FOOTER = '【/历史话题卡】';

export const TYPE_CN = { event: '事件', fact: '事实', decision: '决定', topic: '话题' };
export const TYPE_PREFIX = { topic: 'T', event: 'E', fact: 'F', decision: 'D' };
export const NODE_TYPES = Object.freeze(['topic', 'event', 'fact', 'decision']);
export const EDGE_RELS = Object.freeze(['属于', '因果', '导致', '支撑', '相关']);
export const HOST_SCOPE_PREFIXES = Object.freeze(['dsh', 'claude', 'codex', 'hermes']);

export function scopeFor(host, sessionId) {
  if (!HOST_SCOPE_PREFIXES.includes(host)) throw new Error(`unknown host: ${host}`);
  if (!sessionId) throw new Error('sessionId is required');
  return `${host}:${sessionId}`;
}
