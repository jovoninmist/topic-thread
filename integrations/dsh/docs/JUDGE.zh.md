# 「最近判官错误：DSH LLM returned empty text」排查记录

## 现象

当前会话（scope 名「优化主题图谱布局与侧栏」）的判官结果：

- turn 1：done
- turn 2：failed — `DSH LLM returned empty text`（模型 `deepseek-official/deepseek-flash`）
- turn 3：done

来源不是 DSH 自身，而是插件里的 `packages/core/llm.js: completeDsh()`：

```js
if (text.trim() === '') throw new Error('DSH LLM returned empty text');
```

`completeDsh` 只把 `text-delta` 拼成 `text`；`reasoning-delta` 不进入返回值。
旧版只在循环结束后看到 `finish.reason.kind === 'error' | 'aborted' | 'tool-calls'` 时抛错，
对 `max-tokens` 没有处理。

## 证据

本地 `topic-threads/graph.db` 的 `judged_turns` 统计：

| 模型 | done | failed |
|---|---:|---:|
| `deepseek-official/deepseek-flash` | 47 | 50 |
| `Qwen4-35B-A3B-oQ4e-mtp`（local） | 37 | 1 |

失败原因：34 次 `judge returned no valid JSON object`，17 次 `DSH LLM returned empty text`。
全部 50 次 `deepseek-flash` 失败都发生在这个 DSH 路由上；同一插件用本地
Qwen 的 37 次全部成功。

本会话 turn 2 的 DSH 主请求头记录 `reasoningEffort: "high"`。
判官调用没有显式指定 `reasoningEffort`，因此继承了该模型默认的高推理强度，
而当时的判官预算只有 `judgeMaxTokens = 600`。

## 原因

判官只需要提取一小段 JSON，但模型把几百个 output token 先花在推理上：

1. 预算在输出可见文本之前被 reasoning 用完 → `finish.kind = 'max-tokens'`，
   没有 `text-delta` → `text.trim()` 为空 → `DSH LLM returned empty text`。
2. 如果预算刚好够产出一半 JSON 就截断 → 文本非空但 `parseJudgeResult()` 失败
   → `judge returned no valid JSON object`。

两者是同一个根因的两个落点；这能解释为什么同一模型上失败率高达 50/97，
也能解释本地 Qwen（无高 reasoning 默认预算）几乎没有失败。

## 修复

- `completeDsh` 先通过 `llm.resolveModelInfo()` 查看该路由是否提供 `reasoningEffort: off`；
  支持时把判官调用设为 `off`。不支持的路由保持默认值。
- `judgeMaxTokens` 默认值从 600 提到 1200。
- `finish.kind === 'max-tokens'` 或空文本时，自动用翻倍预算（上限 4000）重试一次；
  第二次仍被截断时输出可读错误 `DSH LLM output hit maxTokens (...) before completing`，
  不再只报“空文本”。
- `lastJudgeError()` 只返回“最近一次已完成的判官状态”中的错误；
  后续成功不会再永远挂着上一次的红色错误条（旧实现会一直显示历史失败）。

## 验证

- 新增 3 个 LLM 单元测试：支持 off 时传入 `reasoningEffort: 'off'`；
  max-tokens / 空文本各重试一次并把 maxTokens 从 600 提到 1200；
  重试后仍失败时报错包含 `maxTokens (1200)`。
- 新增 1 个 store 单元测试：失败之后的一次 done 会清掉 `lastJudgeError`。
- `node --test test/*.test.mjs` → 37 pass。

限制：上述 LLM 修复属于 Host 侧代码，需要重启 DSH 后旧进程才会加载；
重启前运行中的判官仍使用旧逻辑（旧错误条也可能仍显示）。
