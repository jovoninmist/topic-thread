import http from 'node:http';

export async function startMockJudge() {
  const judge = {
    topic_id: '__new__',
    new_label: '发布计划',
    topic_summary: '周五发布，先灰度 10%',
    decisions: [{ label: '灰度比例', detail: '先灰度 10%，下周一全量' }],
    facts: [],
    confidence: 0.9,
  };
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ choices: [{ message: { content: '```json\n' + JSON.stringify(judge) + '\n```' } }] }));
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    url: `http://127.0.0.1:${port}/v1`,
    close: () => new Promise(resolve => server.close(resolve)),
  };
}
