# dsh-sidebar-tint · 让侧栏的「工作区」与「会话」一眼可辨

让 DeepSeek Harness 的侧栏变得易读：**工作区（文件夹）行**成为一枚柔和的浅色胶囊——标题加粗、文件夹图标着色，并在**行尾固定一枚圆形的会话数量徽标**；**会话行**则更安静、略小，视觉上落在工作区之下。

每个会话行只有**一条左边**，四种状态共用同一个位置，颜色就是含义：代理工作时是 **2px 蓝边 + 每 6s 一道淡蓝光带横过该行**；等你回答时是**琥珀色呼吸边**（2s）；任务结束而尚未打开时是**静态 3px 绿边**；空闲则没有。文件夹徽标取该文件夹**可见**子会话中最响的状态——有等待就转琥珀，只有运行中就转蓝调；折叠的文件夹不渲染子行，徽标保持中性灰，不从旧记忆里取颜色。

依据（真实环境 `getComputedStyle`，DSH `0.2.0-rc.2`）：原生侧栏给两类行的颜色**完全相同**——`rgb(249,250,251)`、`14px`、`400`——唯一差别是 2px 的行高和文件夹图标。结果是一整面同色的文字墙。

![状态示意](assets/state-board-en.png)


**语言：** [English](README.md) · [简体中文](README.zh-CN.md) · [العربية](README.ar.md)

---

## 安装

```bash
dsh plugin --profile <profile> add dsh-sidebar-tint
```

桌面版配置文件：

```bash
dsh plugin --profile desktop add dsh-sidebar-tint
```

然后**重启应用**（Web 配置文件下刷新页面即可）。没有设置项，没有选项。

> **确认已生效：** 查看页面源代码，在 `<head>` 中搜索 `dsh-sidebar-tint`；或对 DSH 打印的界面 URL 执行 `curl`，再管道给 `findstr dsh-sidebar-tint`。样式表由服务端直接注入 `<head>`，因此不会出现侧栏先无样式再跳变的情况。计数脚本会作为包含 `dsh-st-count` 的 `<script>` 出现，状态脚本会作为包含 `dsh-st-status` 的 `<script>` 出现；**每一个**文件夹行——展开的与折叠的——都会在行尾显示圆形数量徽标（折叠行的颜色保持中性，见下文）。

## 它改了什么

| 目标 | 之前 | 之后 |
|---|---|---|
| 工作区行背景 | 透明 | 垂直渐变 `rgba(255,255,255,.09 → .05)` + 1px 内描边 `.07` |
| 工作区行悬停 | *（无变化）* | 渐变提亮至 `.13 → .08` |
| 工作区标题 | 400 · `rgb(249,250,251)` | **700** · `#ffffff` |
| 文件夹图标 | 灰色 | `#6fb7ff` |
| 间距 | — | 每个工作区行上方 `8px` |
| 会话标题 | `rgb(249,250,251)` · 14px | `rgba(249,250,251,.68)` · **13.5px** |
| 会话标题悬停 | *（无变化）* | `.95`，带 120ms 颜色过渡 |
| 当前选中的会话 | 白色文字 | 白色 **600** · **蓝色底胶囊**（`rgba(111,183,255,.2)`）· 同一位置的 `3px` `#6fb7ff` 左边（选择器写成两对属性、凑到 `(0,4,0)` 取胜，不用 `!important`） |
| 会话数量徽标 | — | **圆形**徽标固定在**每个文件夹行的行尾**：`22px` 圆（`border-radius:999px`），`11px` 文字，8% 白底 / 78% 白字，`tabular-nums`；只要文件夹有会话（n>0）就显示，**折叠的文件夹同样显示** |
| 会话状态 —— 运行中 | *（只有原生转圈）* | 左侧 `2px` 蓝边 `rgba(111,183,255,.9)` + 每 `6s` 一道淡蓝光带横过该行：宽为行宽的 **55%**、上下各超出 20%、倾斜 `skewX(-12deg)`、渐变峰值 `rgba(111,183,255,.26)`，位于文字**之后**；仅运行行使用 `overflow:hidden` 裁切，沿应用自身的圆角消失 |
| 会话状态 —— 等待你 | *（原生警告点 + 文案）* | **同一位置**的琥珀色左边**呼吸**：`dsh-st-breathe 2s ease-in-out infinite`，`rgba(255,180,84,.98) ↔ .28`，带内发光；标题转 `#ffd7a3`；对打开中的行同样生效（蓝色底胶囊保留） |
| 会话状态 —— 已结束、未打开 | *（原生「Completed」点）* | **同一位置**的静态 `3px` 绿边 `rgba(74,222,128,.92)`，直到你打开该会话；没有动画（两侧绿边已取消） |
| 文件夹聚合状态 | — | 状态脚本按**可见**子会话给文件夹行写 `data-dsh-agg`：有「等待」→ 徽标琥珀（底 `rgba(255,180,84,.18)`、字 `#ffc06e`）且文件夹图标 `#ffb454`；只有「运行中」→ 徽标蓝调（底 `rgba(111,183,255,.16)`、字 `#9ecbff`）；折叠的文件夹没有子行可汇总，徽标保持中性 |
| 会话行的嵌套导线 | — | 会话行左侧 `9px` 处一条 `1px` 竖线 `rgba(255,255,255,.055)`，由 `::after` 绘制：不加 DOM、不改内边距、不改行高 |
| 过长的文件夹名 | *（不预留空间）* | 标题占用弹性空间并**以省略号截断**（`min-width:0` + `text-overflow:ellipsis`）；徽标为 `flex:0 0 auto`，永不收缩、不换行、不被挤出 |

**为什么用「淡蓝底」而不是纯强调色：** 实测对比度显示，纯 `#6fb7ff` 底上的白字仅 **2.12**——不可读。20% 蓝色底上的白字为 **14.2**，同时相对页面背景仍有 **1.37×** 的落差，因此「我正在哪个会话」一眼可辨，而可读性不受损。

### 它**刻意不做**的事

- **不改方向** —— 界面结构保持 LTR，不做任何镜像。
- **不改行本身的宽高** —— 会话行前后都是 **32px**（0.2.2-rc.5 实测）。状态边、光带与导线都不进入布局：边是 `inset box-shadow`，光带是绝对定位的伪元素，导线是 `::after`。徽标位于文件夹行**内部**（`22px` 徽标 + 行的 `gap:6px`），因此标题可用宽度相应变窄，过长的标题改为省略号截断而不是溢出。每个工作区行上方的 `8px` 上边距是**有意为之并已说明**的例外：它在行与行之间拉开文件夹间距，而不触及行尺寸。
- **无网络、页面侧无文件访问、无权限**（`dshhub.permissions.network = []`）。样式表、计数脚本**与状态脚本**都在宿主机上从插件自身的 `lib/` 目录按每次 HTML 请求读取。计数来自页面内已有的数据：应用自身的工作区状态（React fiber `group.sessionCount`），并有 DOM 兜底。状态来自应用自身的原生状态点（`[data-state]`），并以 fiber 兜底（`node.running` / `node.completed` / `node.pendingInteraction`）——同一文档内的内存读取，无请求、无外部主机、无埋点。状态脚本只写会话行的状态类名与文件夹行的 `data-dsh-agg` 属性，不注入任何 DOM 节点。
- **不给阿拉伯文加 `letter-spacing`。** 实测把值调到 2px 证明 `letter-spacing` **不会**断开阿拉伯文的字母连写，但它会让词无故拉宽——因此该值保持为零，而不是按文字系统去「修」。页面本身是 `lang="en"`，标题上没有任何语言属性，所以 `:lang(ar)` 规则其实匹配不到任何元素。

## 工作原理

只用一条官方通道：`webserver/index-inject`。**每次 HTML 请求**，入口都会：

1. 从磁盘重新读取 `lib/sheet.css`、`lib/count.js` **和** `lib/status.js`（与 `lib/index.mjs` 同级），读取失败**或标记缺失**则回退到构建时内嵌的副本；
2. **splice-then-push 哨兵**：从表中删除所有带 `dsh-sidebar-tint` 标记的行，再推入自己的 `{ kind: 'style', text }`——因此即使旧的 fiber 仍挂载着，最新的 fiber 也总是胜出；
3. 对会话计数脚本做同样的事，以 `{ kind: 'script', placement: 'body', text }` 推入，并带自己的标记（`dsh-st-count`）；
4. 对状态脚本（`dsh-st-status`）做同样的事：它只写会话行上的三个状态类名和文件夹行上的 `data-dsh-agg` 属性——边、光带与呼吸全部是行上的纯 CSS，不注入任何 DOM。

```js
root.on('webserver/index-inject', (table) => {
  spliceMarked(table, 'style', STYLE_MARK)
  table.push({ kind: 'style', text: liveText(SHEET_PATH, STYLE_MARK, FALLBACK_CSS) })
  spliceMarked(table, 'script', COUNT_MARK)
  table.push({ kind: 'script', placement: 'body', text: liveText(COUNT_PATH, COUNT_MARK, COUNT_SCRIPT) })
  spliceMarked(table, 'script', STATUS_MARK)
  table.push({ kind: 'script', placement: 'body', text: liveText(STATUS_PATH, STATUS_MARK, STATUS_SCRIPT) })
})
```

由于三个文件每个请求都从磁盘重读，**修改 `lib/sheet.css`、`lib/count.js` 或 `lib/status.js` 后刷新页面即可生效——无需重新构建、无需重启应用**（已在浏览器中实测验证）。

类名在构建时被哈希化（CSS Modules 的 `<指纹>_<名字>`，指纹每次构建都会变），因此选择器只匹配**名字段**，不固定任何前缀：

| 目标 | 选择器 |
|---|---|
| 工作区行 | `[class*="_projectRow"]` |
| 会话行 | `[class*="_sessionRow"]` |
| 行标题（两者） | `[class*="_title"]` |
| 文件夹图标 | `[class*="_folder"]` |
| 文件夹文本框（**纵向**） | `[class*="_projectText"]` |
| 当前打开的会话 | `[class*="_selected"]`（同一规则里把这一对属性写两遍，凑到 `(0,4,0)`） |
| 计数徽标（自有元素） | `.dsh-st-count` |
| 会话状态来源（原生） | `[class*="slot"] [data-state]` |
| 状态左边（行类名） | `.dsh-st-live` · `.dsh-st-wait` · `.dsh-st-done` |
| 嵌套导线（行伪元素） | `[class*="_sessionRow"]::after` |
| 文件夹聚合（文件夹行属性） | `[class*="_projectRow"][data-dsh-agg="wait"]` 与 `[class*="_projectRow"][data-dsh-agg="live"]` |

它们全部集中在一处：`src/sheet.css` 顶部的 **«PREFIX-FREE SELECTORS»** 块。计数脚本（`src/count.js`）与状态脚本（`src/status.js`）同样按名字段匹配（`projectRow` / `sessionRow` / `groupSection` / `sessionOverflowButton` / `projectText` / `slot`），不固定前缀。

**为什么不固定前缀（实测）：** 指纹哈希**每次构建都会变**——DSH `0.2.0-rc.2` 的行前缀是 `hIlkoa_`、容器前缀是 `_9lTDKa_`；`0.2.2-rc.5` 变成 `wnFoaW_` 与 `GAkraW_`。写死在选择器里的旧前缀在升级后匹配 **0** 个元素，而样式表照常注入：没有报错、没有警告，侧栏**静默地**什么都没变。去掉前缀后，同一份样式表在 `0.2.2-rc.5` 与 `0.2.3-alpha.2` 上都能匹配。名字段里保留前导下划线（`_projectRow`），避免匹配到任何恰好含这个词的其它类。

**计数来源，按优先级（2026-10-16 实测）：**

1. **应用自身的状态** —— 从该行的 React fiber props 读取 `group.sessionCount`（只读、内存内、无请求）。在 **10/10** 个展开文件夹上与 *(可见会话行 + `Show N more sessions` 的数字)* **完全一致**（例如 `5 可见 + “Show 23 more” = 28`），并且它是折叠文件夹的**唯一**来源——折叠时其会话在 DOM 中根本不渲染（17 个折叠行，其中 16 个计数 > 0）。
2. **容器 DOM 计数** —— 该文件夹自己的 `groupSection` 内的 `sessionRow` 行数，加上溢出按钮的数字。
3. **扁平顺序兜底** —— 会话行在扁平树顺序中紧跟其文件夹行（1.1.0 的原始方法），仅在分组容器消失时使用。

若折叠文件夹三者皆不可用，则**不显示徽标**——绝不把不完整的计数当作完整计数展示。该侧栏实测快照（2026-10-17，1.5.0）：**27 个工作区 · 共 91 个会话 · 27 枚徽标**（1.4.0 快照为 27 个工作区 · 95 个会话 · 26 枚徽标；应用自身数据发生了变化，徽标之和等于 `group.sessionCount` 之和）。该次快照里每个可见工作区都至少有一个会话，因此每个文件夹行都带有徽标。

**徽标尺寸：** 一位数与两位数的计数保持同样大小的 **22px 圆形**（实测：`1` 与 `99` ⇒ 22px）；当文件夹达到 **100 个及以上会话**（三位数）时，元素变宽为 **胶囊形**——高度仍为 22px、宽约 26.3px（实测：`100` ⇒ 26.33px）——这是有意为之，以便完整显示计数而不缩写。

⚠ **实测陷阱：** `_projectText` 是 **`flex-direction: column`** 的盒子，把徽标追加进去会让它落到行中间的**第二行**（这正是 1.1.0 的缺陷）。因此徽标追加到行本身（`_projectRow`：flex 行，`gap:6px`、`padding:0 8px`、`flex-wrap:nowrap`）。

**若 DSH 升级后插件失效**，如今只可能有一种原因：**类名段本身改了**（指纹变化不再影响）。打开开发者工具，在侧栏搜索 `projectRow` / `sessionRow`，把 `src/sheet.css` 顶部 «PREFIX-FREE SELECTORS» 块里的名字段（必要时连同 `src/count.js` 与 `src/status.js`）改成实际值，重新构建即可——或直接改 `lib/sheet.css` 再刷新页面，无需构建。

## 会话状态（1.6.0）

应用本身就在**每个会话行内**暴露了状态。状态脚本先读这个原生信号，绝不臆造状态：

| 应用的原生信号（行内） | 含义 | 我们的标记 |
|---|---|---|
| `data-state="ongoing"`（转圈） | 代理正在工作（或某个子代理在跑） | 左侧 `2px` 蓝边 `rgba(111,183,255,.9)` + 每 `6s` 一道淡蓝光带 |
| `data-state="warning"` + 隐藏文案「Waiting for answer」/「Waiting for approval」/「Plan awaiting review」 | 等你：`pendingInteraction.kind` = `question` / `approval` / `plan-review` | 同一位置的琥珀色呼吸边（`2s`，`rgba(255,180,84,.98) ↔ .28`，带内发光）；标题 `#ffd7a3` |
| `data-state="done"` + 隐藏文案「Completed」 | 本轮已结束且尚未打开 | 同一位置的静态 `3px` 绿边 `rgba(74,222,128,.92)`，无动画 |
| 无状态元素 | 空闲 | 无 |

若 DOM 信号缺失（例如 DSH 升级后），脚本回退到行的 React fiber：`node.running`、`node.runningSubagentCount`、`node.completed`、`node.pendingInteraction`——正是应用自己绘制状态点所用的字段。

**其他模式——实测而非猜测：** 会话模型只暴露**这四种**状态。设计系统的 `StateDot` 支持 `error` 颜色，但侧栏**从不给会话发出该状态**（会话状态没有错误字段），因此本插件刻意**不加红色**；此版本也没有「排队」「暂停」之类的会话状态。空闲行不加任何标记。

**一条左边，一个含义。** 1.5.x 里「运行中」与「等待」是同一道扫过整行的光波（只换颜色），「已结束」是**两侧**绿边；1.6.0 收成一条左边缘，四种状态共用同一个位置：**颜色就是状态**。扫一眼左侧那一列即可，不必逐行比较不同的形状。两侧绿边也已取消——一个从两侧包住行的框读起来像「选中范围」，而不是「状态」。边用物理左侧的 `inset box-shadow` 而非逻辑 `inline-start`：侧栏整体是 LTR，`inset` 不读 `direction`，因此阿拉伯文标题也安全。

**优先级（高 → 低）：** 选中/打开的行（蓝色底胶囊 + `3px` 蓝边，按 `(0,4,0)` 取胜）→ 等待你（琥珀色呼吸边）→ 运行中（蓝色光带）→ 已结束、未打开（静态绿边）→ 空闲（无）。脚本从不在选中行上写「已结束」。注意 `animation` 里的 `box-shadow` 压过普通声明，因此「选中且等待」的行会**同时**显示蓝色底胶囊和琥珀色呼吸边——这正是要的效果：状态不在你注视它的那一刻消失。

**「结束直到打开」如何保持：** 绿色出现在应用原生 `done` 时，或出现在 `live|wait → idle` 的活动结束后（先经一轮确认）；应用自己的 `completionUnread` 只在客户端内存中，**不会加给主视图当前打开的会话**，刷新页面即丢失。因此脚本另外把结束标记写进**本标签页的 `sessionStorage`**（键 `dsh-st-done-v1`）：刷新后仍在，点击/选中该行时立即删除（打开＝已读），也不会带到别的标签页。刻意不用 `localStorage`——结束提醒属于你看到它结束的那个标签页，而不是未来所有标签页。绿色在行被选中或重新活动时立刻消失。

**不挪动、不增高、不增加 DOM：** 运行中的光带是**会话行自身的一个伪元素**——`::before`，只在 `.dsh-st-live` 行上生成：宽为行宽的 **55%**，上下各高出 20%，水平渐变 `transparent → rgba(111,183,255,.26) → transparent`，倾斜 `skewX(-12deg)`，以 **`6s linear infinite`** 从 `translateX(-120%)` 移动到 `translateX(220%)`。它是 `position:absolute; z-index:0; pointer-events:none`；行是 `position:relative`，且**仅运行行**使用 `overflow:hidden` 做裁切，让光带沿应用自身的圆角消失。行的直接子元素为 `position:relative; z-index:1`，文字绘制在**光带之上**。等待行不用伪元素，只有 `@keyframes dsh-st-breathe` 里的 `box-shadow`；已结束行是一句静态 `inset box-shadow`。这三者都不进入布局：行高仍是 **32px**（0.2.2-rc.5 实测），标题盒不位移，选中行的蓝色底胶囊由我们声明、其余会话行背景完全交给应用。`prefers-reduced-motion: reduce` 下去掉两处动画（光带静止、呼吸停止），颜色保留。

### 文件夹聚合状态

状态脚本每轮把每个文件夹容器（`groupSection`）里**可见**子会话的状态汇总，取最响的一个（`wait` 压过 `live`），写到文件夹行的 `data-dsh-agg` 属性上，徽标随之换色：

| 可见子会话里有什么 | 徽标 | 文件夹图标 |
|---|---|---|
| 至少一个「等待你」 | 底 `rgba(255,180,84,.18)`、字 `#ffc06e` | `#ffb454` |
| 只有「运行中」 | 底 `rgba(111,183,255,.16)`、字 `#9ecbff` | 保持默认 `#6fb7ff` |
| 都没有 | 默认中性（8% 白底 / 78% 白字） | 默认 `#6fb7ff` |

「等待」压过「运行中」是有意为之：与你有关的状态优先于与你无关的活动。聚合只换颜色，徽标的大小、位置与计数方式不变。

**明确的限制：折叠的文件夹不聚合。** 折叠时应用给它的 `group.sessions` 是空数组，子行在 DOM 里根本不渲染，因此没有可汇总的东西——徽标**刻意保持中性灰**，绝不用上一次记忆里的颜色，以免文件夹对你说谎。展开后，脚本的下一轮（700ms 轮询或 DOM 变化触发的防抖轮询）会重新汇总并着色。

### 嵌套导线

会话行左侧 `9px` 处（变量 `--dsh-st-guide-x`）有一条 `1px` 竖线，颜色 `rgba(255,255,255,.055)`，由会话行自身的 `::after` 绘制：**不加 DOM 节点、不改内边距、不改行高**。线在行上方与下方各多出 `2px`，让相邻会话行几乎连成一条；应用给每行套的间隙会在行与行之间切出细小的断口（可接受：给出节奏，而不是一根突兀的绳子）。它是 `z-index:0`，文字绘制在它之上。

## 构建

```bash
npm run build     # 将 src/sheet.css + src/count.js + src/status.js 内嵌进 lib/index.mjs，
                  # 复制 lib/sheet.css、lib/count.js 与 lib/status.js，并生成 lib/index.d.ts
```

零依赖：唯一的编辑面是 `src/`（`sheet.css`、`count.js`、`status.js`、`index.mjs`）。`prepack` 会执行同一条构建，所以 `npm pack` / `npm publish` 的内容始终与 `src/` 一致。

⚠ **实测构建陷阱：** 内嵌源码必须使用**替换函数**——`template.replace('__COUNT_SCRIPT__', () => JSON.stringify(count))`。直接传入 JSON 文本会让 `String.replace` 解释 `$` 模式，而 `$'`（来自 `'__reactFiber$'`）会把模板剩余部分注入字符串中间，产出语法无效的 `lib/index.mjs`。

## 配色方案

所有基础配色都是 `:root` 上的 CSS 自定义属性（状态光带与聚合色例外，见本节末尾）。把下面任意一段放进你已有的自定义 CSS 位置（或追加到样式表中）即可换色，无需重新构建。

**DeepSeek Cyan —— 默认**

```css
:root { --dsh-st-folder-icon: #6fb7ff; --dsh-st-accent: #6fb7ff; }
```

**Warm Amber（暖琥珀）**

```css
:root {
  --dsh-st-folder-top: rgba(255, 196, 120, .12);
  --dsh-st-folder-bottom: rgba(255, 196, 120, .05);
  --dsh-st-folder-top-hover: rgba(255, 196, 120, .17);
  --dsh-st-folder-bottom-hover: rgba(255, 196, 120, .09);
  --dsh-st-folder-ring: rgba(255, 196, 120, .16);
  --dsh-st-folder-icon: #ffb454;
  --dsh-st-accent: #ffb454;
  --dsh-st-session-fg: rgba(255, 240, 220, .66);
  --dsh-st-session-fg-hover: rgba(255, 240, 220, .95);
}
```

**Nordic Emerald（北欧翡翠）**

```css
:root {
  --dsh-st-folder-top: rgba(120, 255, 200, .10);
  --dsh-st-folder-bottom: rgba(120, 255, 200, .04);
  --dsh-st-folder-top-hover: rgba(120, 255, 200, .15);
  --dsh-st-folder-bottom-hover: rgba(120, 255, 200, .08);
  --dsh-st-folder-ring: rgba(120, 255, 200, .14);
  --dsh-st-folder-icon: #5fe3b0;
  --dsh-st-accent: #5fe3b0;
}
```

**Minimal Slate（极简岩灰）—— 无强调边，最克制**

```css
:root {
  --dsh-st-folder-top: rgba(255, 255, 255, .055);
  --dsh-st-folder-bottom: rgba(255, 255, 255, .025);
  --dsh-st-folder-top-hover: rgba(255, 255, 255, .085);
  --dsh-st-folder-bottom-hover: rgba(255, 255, 255, .05);
  --dsh-st-folder-icon: #9aa4b2;
  --dsh-st-accent: transparent;
  --dsh-st-session-fg: rgba(249, 250, 251, .60);
}
```

可单独调整的变量：`--dsh-st-folder-top` · `--dsh-st-folder-bottom` · `--dsh-st-folder-top-hover` · `--dsh-st-folder-bottom-hover` · `--dsh-st-folder-ring` · `--dsh-st-folder-fg` · `--dsh-st-folder-icon` · `--dsh-st-session-fg` · `--dsh-st-session-fg-hover` · `--dsh-st-accent` · `--dsh-st-active-bg` · `--dsh-st-active-edge` · `--dsh-st-count-bg` · `--dsh-st-count-fg` · `--dsh-st-count-size` · `--dsh-st-count-box` · `--dsh-st-guide` · `--dsh-st-guide-x`。状态边的颜色另有三个：`--dsh-st-live-edge` · `--dsh-st-wait-edge` · `--dsh-st-done-edge`。

> **状态与聚合的颜色不全是变量。** 运行中的光带是 `src/sheet.css` 里写死的 `linear-gradient`（峰值 `rgba(111,183,255,.26)`，没有独立变量）；等待行的呼吸明暗写在 `@keyframes dsh-st-breathe` 的两端（`rgba(255,180,84,.98/.28)`）；文件夹聚合时的徽标与图标颜色也写死在聚合规则里。要改这些，改 `src/sheet.css` 后重新构建，或直接改 `lib/sheet.css` 再刷新页面。

**更强的「我在这里」**（底色更亮，仍可读）：

```css
:root { --dsh-st-active-bg: rgba(111, 183, 255, .30); --dsh-st-active-edge: 4px; }
```

**最安静的当前会话**（只留边线，不要底色）：

```css
:root { --dsh-st-active-bg: transparent; --dsh-st-active-edge: 3px; }
```

> 设 `--dsh-st-accent: transparent` 可去掉当前选中会话的左侧强调边线（状态边不受影响）：在 LTR 界面里，阿拉伯文（RTL）标签左侧的这条边线可能显得突兀，而侧栏原有的选中背景已经承载了选中信号。同理，这条边线用的是物理 `inset`（永远同一侧），而不是逻辑属性 `inset-inline-start`——后者会随文字方向跳边。

## 许可证

MIT

