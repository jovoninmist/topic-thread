# Benchmarks — A/B/C (bring your own data)

No private data is shipped here. Run it on **your** transcript + your golden questions.

## Questions format (JSONL)

```json
{"id":"f1","type":"fact","q":"端口映射后外网端口是多少？","need":[["18080"]]}
{"id":"d1","type":"decision","q":"最后决定怎么做？","need":[["RPA"],["导出"]]}
{"id":"a1","type":"abstain","q":"CPU 型号？","abstain":true}
{"id":"t1","type":"timeline","q":"12-16 发生了什么？","any2":["迁移","配置"]}
```

- `need`: list of groups; **all** groups must hit; each group = list of acceptable synonyms.
- `any2`: ≥2 keywords hit.
- `abstain`: true → answer must express “不知道” (penalizes hallucination).

## Run

```bash
# 1) build the graph from the same transcript once
topic-threads build --input chat.jsonl --db .topic.db

# 2) run A/B/C on the golden questions
python benchmarks/run_eval.py --input chat.jsonl --db .topic.db --scope chat:chat \
  --questions your_questions.jsonl \
  --base-url https://api.openai.com/v1 --api-key "$OPENAI_API_KEY" --model gpt-4o-mini
```

What each method sees (same model, same 18k-char budget):

| method | context |
|---|---|
| `A_linear` | last 18k chars of transcript |
| `B_rag` | BM25 top-12 message chunks |
| `C_net` | `topic_route` → top-2 topic cards + evidence (from the built graph) |

The script prints/saves `benchmark-report.md`: overall accuracy + by type + avg prompt tokens.

## Notes

- README quotes an author **self-test** on a private 63-question set (C 96.8% vs RAG 84.1%,
  tokens 4672 vs 7379). That dataset is **not** in this repo — run this script on your own
  data to verify.
- `example_questions.jsonl` is a 4-question toy set for `examples/demo/messages.jsonl`.
- LLM-judge / blind evaluation is left to the researcher; the built-in scorer is keyword-based
  (deterministic, cheap, transparent).
