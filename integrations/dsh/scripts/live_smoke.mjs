import { completeLocal } from '@topic-thread/core/llm.js';
import { DEFAULT_SETTINGS } from '@topic-thread/core/settings.js';
import { buildJudgePrompt, parseJudgeResult } from '@topic-thread/core/judge.js';
import { buildGraph } from '@topic-thread/core/extract.js';

const settings = {
  ...DEFAULT_SETTINGS,
  judgeMode: 'local',
  judgeBaseUrl: process.env.TOPIC_THREADS_JUDGE_BASE_URL || DEFAULT_SETTINGS.judgeBaseUrl,
  judgeModel: process.env.TOPIC_THREADS_JUDGE_MODEL || DEFAULT_SETTINGS.judgeModel,
};
const judgePrompt = buildJudgePrompt({
  userText: '我们决定周五发布，先灰度 10%，下周一全量。',
  assistantText: '好的：周五发布，先灰度 10%，下周一全量。',
  topics: [{ id: 'T1', label: '发布计划', summary: '讨论发布日期和灰度节奏' }],
});
console.log('=== judge prompt (len) ===', judgePrompt.length);
const judgeRaw = await completeLocal(settings, { prompt: judgePrompt, maxTokens: 600, timeoutMs: 60000 });
console.log('=== judge raw ===');
console.log(judgeRaw.slice(0, 2000));
console.log('=== judge parsed ===');
console.log(JSON.stringify(parseJudgeResult(judgeRaw), null, 2));

const messages = [
  { role: 'human', text: '路由器可以做端口映射吗？', tm: '12-23 10:00' },
  { role: 'ai', text: '如果 WAN 口有公网 IPv4，就可以做映射：外网 18080 到内网 8080。', tm: '12-23 10:01' },
  { role: 'human', text: '映射好了，外网通了。', tm: '12-23 10:02' },
  { role: 'ai', text: '记得配 DDNS，因为重新拨号 IP 会变。', tm: '12-23 10:03' },
];
console.log('=== build graph ===');
const graph = await buildGraph(messages, (prompt, opts) => completeLocal(settings, {
  prompt,
  maxTokens: opts.maxTokens,
  timeoutMs: 180000,
}), { chunkSize: 40, onProgress: (p) => console.log('progress', p) });
console.log(JSON.stringify({ nodes: graph.nodes, edges: graph.edges, chunks: graph.chunks, failedChunks: graph.failedChunks, lastError: graph.lastError }, null, 2));
