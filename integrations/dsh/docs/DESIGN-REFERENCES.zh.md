# 节点图 / 时间线：交互与视觉参考

这一轮把节点图和时间线按“交互设计师 + UI 设计师”的标准重新过了一遍。
参考的是成熟产品的交互模式，不复制它们的代码与视觉资产。

## 参考项目与采用点

| 参考 | 关键交互/视觉模式 | 本轮采用 |
|---|---|---|
| [Obsidian Graph View](https://obsidian.md/help/plugins/graph) | 悬停高亮该节点及其连接；滚轮缩放、拖拽平移；Groups 用颜色分组；Display 里有 Text fade threshold / Node size / Link thickness；Forces 可调 | 悬停/选中时邻域聚焦，其余节点淡出；节点大小按类型/度数；标签用碰撞剔除并按缩放渐隐；焦点边带方向箭头；进场淡入 + `↻ 重排` 动效；话题簇有淡色轮廓 |
| [Neo4j Bloom](https://neo4j.com/docs/bloom-user-guide/current/) | Legend panel 说明颜色含义；Scene interactions 以选择对象为焦点展开，周围信息退到背景 | 图例常驻左下；选中或 hover 后只高亮一环邻居；保留固定的显示/隐藏详情开关 |
| [force-graph](https://github.com/vasturiano/force-graph) | Canvas 上的节点/连线 hover、点击、拖拽、缩放/平移；节点标签；线的粗细/方向不随缩放失真 | 保持 1:1 指针缩放与拖动；线宽、标签字号不随缩放变形；保留 fit 按钮与双击复位 |
| [Mermaid Timeline](https://mermaid.js.org/syntax/timeline.html) | 时间周期下有多个事件；按 section 分组并给同组一致的颜色；chronological 排序 | 时间标尺按天分带（12-26 / 12-27），带内只显示 HH:MM；每个话题是一条时间分支树 |
| [d3-force](https://d3js.org/d3-force) / [d3-force-cluster](https://github.com/ericsoco/d3-force-cluster) | force simulation：吸引/排斥/碰撞/冷却；簇心引力 | （沿用上一轮）按 topic 聚簇的力导向布局，不与本轮视觉层冲突 |

## 对应到具体 UI 的原则

1. **渐进披露**：关系最密集的视图只画出能放下的标签；hover 时给邻域聚光，
   选中后则锁定邻域高亮，其余全部淡出。不让“所有线、所有字”同时抢注意力。
2. **一处一个焦点**：悬停或选中只有一个视觉中心；颜色只编码节点类型，不额外装饰。
3. **分组先于单点**：先看到话题簇（淡 teal 的圆角包络 + 虚线边），再读簇里的节点。
   包络只做背景，不增加新的图例色。
4. **时间有刻度**：时间标尺是坐标结构的一部分：天带 + 时间刻度 + 竖向引导线；
   所有话题根统一在标尺下一条横带，标签错层防重叠；子节点向下按时间分叉。
   话题↔话题关系用虚线，与树形分支的实线区分。
5. **反馈即时**：hover、拖拽、缩放、详情切换都有状态变化；无选中时 hover 也能
   看见它的邻居，而不是必须点击。

## 与已有实现的边界

- 没有引入第三方 UI 库或图标字体；样式仍全部用 DSH 主题 token / 原生 canvas + SVG。
- 参考图里的“Arrows / Link thickness slider / text fade threshold slider”没有照搬成
  额外面板；这里只保留对这个面板真正有用的自动策略和按钮，避免增加第二个设置入口。
- 时间线的 day band 与话题树是 Topic Thread 自己的数据语义，不是通用甘特图。
