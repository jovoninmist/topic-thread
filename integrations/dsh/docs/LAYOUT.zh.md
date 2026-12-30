# 节点图布局：选型与实现

## 为什么要改

话题图的数据形态很固定：一个 topic 连着若干属于它的 fact / decision / event，
topic 之间通常没有边。以 53 节点的真实样例为例：

- 7 个 topic，children 数分别为 14 / 9 / 6 / 5 / 5 / 4 / 3；
- 46 条边，全部是 `属于`；没有 topic-topic 边；
- 7 个连通分量，每个就是一个星形簇。

单纯全节点斥力 + 弱连线弹簧，会让不同簇的叶子互相排斥到全图各处；
topic 之间没有边把它们分组，图就会变成“一锅粥”。要先识别话题簇，
再在簇间分配空间，簇内再用力导向排布。

## 开源项目对照

| 项目 | 可借鉴的点 | 为什么没有直接引入 |
|---|---|---|
| [d3-force](https://github.com/d3/d3-force) | velocity Verlet 积分；link / many-body / collide / center 力模型 | 我们的实现本来就按它的模型写的；全部依赖会增大单文件插件的交付面 |
| [d3-force-cluster](https://github.com/ericsoco/d3-force-cluster) | 把每个节点拉向自己所属簇的中心（源自 Mike Bostock 的 Clustered Force Layout） | 只提供“凝聚”，没有集群之间互斥的槽位；照它的算法移植不到 40 行 |
| [Graphology ForceAtlas2](https://github.com/graphology/graphology/tree/master/src/layout-forceatlas2) | Gephi 的 ForceAtlas2：面向社区聚类的引力/斥力调节（linLog、gravity、barnesHut） | 功能强，但浏览器包大；我们的簇已经是明确的话题星形，不需要社区发现 |
| [Cytoscape.js CoSE-Bilkent](https://github.com/cytoscape/cytoscape.js-cose-bilkent) | compound node 布局，对“簇”有原生支持 | 迭代成本高，整套布局引擎对 53 节点的单文件 canvas 过重 |
| [d3-hierarchy pack](https://d3js.org/d3-hierarchy/pack) | 圆盘打包（cluster discs 不重叠） | 只借用思路，自己写了一个确定性的轻量 pack（无新依赖） |

## 采用的两阶段聚类布局

入口：[client.js](../client.js) 里的 `assignGraphClusters`、
`packClusterCenters`、`prepareForceGraph`。

1. **分簇**：每个 `topic` 作为簇种子，做多源 BFS 把邻域分配给最近的 topic；
   没有 topic 的连通分量自成一簇，选连接数最高的节点当锚点。
2. **第一阶段 — 簇内凝聚**：在原有 `link` 弹簧、全局斥力与碰撞之外，
   给每个非锚点节点加一个指向 topic 锚点的向心引力
   (`clusterStrength = 0.08`)；冷却到静止后，得到每个簇紧致的样子。
3. **圆盘打包**：量出每簇半径（锚点至成员的最远圆周 + 12px 余量），
   按半径从大到小做圆盘排布（`clusterGap = 24px`），然后把每簇整体平移到自己的槽位。
4. **第二阶段 — 锚点槽位弹簧**：给每个 topic 锚点加回槽弹簧
   (`clusterSlotStrength = 0.25`)；其它节点仍被 topic 吸引。最终每个簇
   吃在自己的圆盘区域里，邻簇有 58px 的包围圆间隙、节点零重叠。
5. **互动的保留**：用户拖动 topic 锚点时，同步更新它所在簇的 slot，
   整簇跟着走；拖其它成员则只在该簇内调整。同一份图（按节点/边签名）
   切标签页或刷新时复用上次位置与槽位，不重置用户拖出来的布局。

单簇/无 topic 的图不启用打包，回退到原来的力导向布局。

## 真实验收数据（53 节点样例）

- 簇内节点平均距离 119.5，簇间平均距离 458.9（3.84 倍）；
- 簇包围圆最小间隙 58px；节点重叠 0；
- 布局包围盒 785×835；初始布局（含二阶段）在 Node 本机约 17ms 完成；
- 浏览器实测：拖动中心 topic 后，其簇随锚点移动；切到「时间线」再切回，
  布局和选中状态保持；轮滚缩放 / 隐藏详情 / 选中详情均正常。

## 大图回归：把「没冷却完」挡在画布外（2026-12-27）

125 节点的「三台电脑的分工与协作方案」是 2 个 topic 簇（114 + 11）。
旧实现按节点数设了固定 tick 上限（121–300 个节点只有 80 步），恰好在二阶段
力模拟还在大幅过冲时截停：坐标跑到 1e16 量级，`fitView` 把缩放压到下限后
画布变成空白（控制台不报错）。

修复与机制：

- 冷却预算改为从 alphaDecay 推导：`ceil(log(alphaMin)/log(1-alphaDecay)) + 60`
  （并保底 240 步），不再按节点数拍脑袋截短；两阶段都必须走到 `alphaMin`。
- 布局合格性检查 `sane()`：所有坐标必须有限，且总跨度 < 50000；否则整体回滚到
  布局前的位置，退回原来的普通力导向 warm-start，不把坏数据交给画布。
- `prepareForceGraph` 在阶段 1、打包前、阶段 2 之后都有 finite 检查。
- 新增 125 节点回归测试（2 个 topic 簇、113+10 个 children）：必须 prepared=true、
  alpha <= alphaMin、坐标有限、跨度 <50000、无节点重叠。

## 三簇大图回归：给力模拟里的每个节点限速（2026-12-30）

「阿呆工作复盘」的 scope 是 3 个 topic 簇（含 anchor 138 / 38 / 6 个节点，
179 条 `属于` 边，其中最大的 topic 有 137 个子节点）。它复现了第二次空白画布：

- 阶段 1 用满 205 tick 冷却预算，结束时总跨度仍有 1.7e6（阈值 50000），
  `sane()` 判定不合格并整图回滚；
- 回滚后 `prepareForceGraph` 返回 false，`GraphCanvas` 退回普通 warm-start；
  48 tick 后坐标已经到 1e20 量级；`fitView` 把缩放压到 0.16 下限，
  画面只剩点阵背景，控制台没有异常。

根因不是冷却步数，而是每条边的力没有上限：topic anchor 是星形簇的中心，
137 条子边的弹簧力都累加在同一节点上，第一 tick 速度就约 4,200 px/tick。
节点越多、簇越大，速度越大，alpha 衰减来不及把它拉回来；`sane()` 挡住了
阶段 1 的坏坐标，却挡不住随后的普通 warm-start。

修复：在 `stepForceGraph` 的速度积分之后，把每个节点的位移限制在
`GRAPH_FORCE.maxSpeed = 120`（与 `linkDistance` 同量级）以内，只裁剪速度，
不改变力的模型、簇打包或交互逻辑。阶段 1 / 2 与单簇回退都走同一个 `stepForceGraph`，
所以三处一起受保护；`prepareForceGraph` 的两阶段检查保留。

- 新增 182 节点 / 3 簇（137 + 37 + 5 个 children）回归测试：
  去掉速度上限时 `prepareForceGraph` 返回 false（测试失败），加上后返回 true，
  坐标有限、跨度 < 50000、节点无重叠；测试断言 `GRAPH_FORCE.maxSpeed > 0`。
- 浏览器复测：同一 scope 随会话增长到 195 节点 / 192 边后，话题 → 节点图
  正常画出 3 个完整簇，控制台无报错；单簇 138 节点走 warm 回退也收敛到
  538×551 且零重叠（Node 里模拟验证）。

## 参考链接

- d3-force — https://github.com/d3/d3-force （ISC）
- d3-force-cluster — https://github.com/ericsoco/d3-force-cluster （BSD-3-Clause）
- ForceAtlas2 论文 — Jacomy et al., PLoS ONE 2014, https://doi.org/10.1371/journal.pone.0098679
- Graphology ForceAtlas2 — https://github.com/graphology/graphology/tree/master/src/layout-forceatlas2
- Cytoscape.js CoSE-Bilkent — https://github.com/cytoscape/cytoscape.js-cose-bilkent
- d3-hierarchy pack — https://d3js.org/d3-hierarchy/pack
