/**
 * Tokenization and TF-IDF scoring. Pure local code, no model calls and no
 * third-party dependencies.
 */
const ASCII = /[a-z0-9_.\-]+/g;
const CJK = /[\u4e00-\u9fff]+/g;

/** Lowercase; CJK bigrams plus ASCII words. */
export function toks(value) {
  const s = String(value ?? '').toLowerCase();
  const out = s.match(ASCII) ?? [];
  for (const run of s.match(CJK) ?? []) {
    if (run.length === 1) out.push(run);
    else for (let i = 0; i < run.length - 1; i++) out.push(run.slice(i, i + 2));
  }
  return out;
}

/** IDF over a list of token sets (one per document). */
export function idfTable(docs) {
  const n = docs.length;
  const df = new Map();
  for (const doc of docs) {
    const set = doc instanceof Set ? doc : new Set(doc);
    for (const w of set) df.set(w, (df.get(w) ?? 0) + 1);
  }
  const idf = new Map();
  for (const [w, c] of df) idf.set(w, Math.log(1 + n / (1 + c)));
  return idf;
}

/** Sum of query token IDF weights shared with a document. */
export function overlapScore(queryTokens, docTokens, idf) {
  let score = 0;
  for (const w of queryTokens) {
    if (docTokens.has(w)) score += idf.get(w) ?? 0;
  }
  return score;
}

/**
 * Rank documents by shared-token IDF. Each doc is {text, ...} or a string.
 * Returns entries with score > 0, highest first, stable by source order.
 */
export function rankByQuery(query, docs, { idf = null } = {}) {
  const qt = new Set(toks(query));
  if (qt.size === 0) return [];
  const docSets = docs.map(d => new Set(toks(typeof d === 'string' ? d : `${d?.label ?? ''} ${d?.summary ?? ''} ${d?.detail ?? ''}`)));
  const table = idf ?? idfTable(docSets);
  const scored = docs.map((doc, index) => ({ doc, score: overlapScore(qt, docSets[index], table), index }));
  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.filter(x => x.score > 0);
}
