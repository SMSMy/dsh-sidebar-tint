# dsh-sidebar-tint

**版本 1.8.2** · [GitHub](https://github.com/SMSMy/dsh-sidebar-tint) · npm：`dsh-sidebar-tint`。
显示名称：**Sidebar Status（侧栏状态）**。

[![Publish](https://github.com/SMSMy/dsh-sidebar-tint/actions/workflows/publish.yml/badge.svg)](https://github.com/SMSMy/dsh-sidebar-tint/actions/workflows/publish.yml)
[![npm](https://img.shields.io/npm/v/dsh-sidebar-tint)](https://www.npmjs.com/package/dsh-sidebar-tint)
[![downloads](https://img.shields.io/npm/dm/dsh-sidebar-tint?label=downloads)](https://www.npmjs.com/package/dsh-sidebar-tint)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

为 **DeepSeek Harness** 的侧栏提供一个轻量控制面板：工作区行显示为带底色的胶囊，会话行更安静，每个会话用**同一条左侧边缘**表达状态；顶部新增「置顶」条和一行带文字标签的工具。内置四套主题、0–100% 着色强度滑杆、独立的 0–200% 动画光效滑杆、**阿拉伯语/英语/中文界面**，以及 JSON 设置的导出/导入。纯 CSS/JS，无依赖、无网络、无权限。

![dsh-sidebar-tint](assets/hero.png)

![四套主题](assets/themes.png)
![三种语言](assets/languages.png)

**语言：** [English](README.md) · [简体中文](README.zh-CN.md) · [العربية](README.ar.md)

---

## 安装

```bash
dsh plugin --profile desktop add dsh-sidebar-tint
```

重启应用（或在网页界面刷新页面）。样式表与两个脚本在**每次 HTML 请求**时从 `lib/` 重新读取，因此之后修改只需刷新页面。

## 变化内容

| 元素 | 之前 | 之后 |
|---|---|---|
| 工作区行 | 透明 | 竖向渐变 + 1px 内描边（classic：`.09 → .05`，描边 `.07`） |
| 工作区标题 | 400 · `rgb(249,250,251)` | **700** · 主题前景色 |
| 会话标题 | 14px | `rgba(249,250,251,.68)` · **13.5px** |
| 当前会话 | 白字 | 白色 600 · 蓝色底 `.20` + **3px** 边（以 (0,4,0) 选择器特异性胜出，不用 `!important`） |
| 计数徽章 | — | 行末 **22px** 胶囊：总数 + **等待数**（琥珀色）+ 有 `goal` 时的**进度环** |
| 会话状态 | 原生圆点 | **同一条左侧边缘**：蓝色 2px + 6s 光带（运行中）· 琥珀 3px 呼吸 2s（等待）· 绿色静止（已完成）· 暗绿（>24h 未读） |
| 嵌套引导线 | — | 会话行 `::after` 在 `left: 9px` 画 1px 细线 |
| 侧栏顶部 | — | 细工具行（隐藏空文件夹开关 + 设置）与吸顶**置顶**条 |
| 自定义 | CSS 变量 | **4 套主题 + 着色滑杆 + 动画光效滑杆 + 语言 + JSON 导出/导入** |

## 主题与强度

`classic`（默认半透明白玻璃）· `darker`（近黑描边胶囊）· `light`（深色侧栏上的浅色胶囊 + 深色标题）· `muted`（低饱和石板灰）。**着色滑杆**通过 `--dsh-st-i` 同时缩放背景/边缘透明度**和边缘宽度**。**动画光效滑杆**（0–200%，`--dsh-st-wave`）独立控制运行中的光带和等待呼吸光晕，不影响静态边缘；默认 100% 是安静效果，200% 为双倍亮度，因此当前效果不是上限。0% 着色时不留边缘；字体样式保留。设置保存在 `localStorage` 的 `dsh-sidebar-tint.settings.v1`。

## 语言

`auto` 跟随 DSH 根据语言偏好写入的 `html[lang]`（回退到浏览器语言，再回退到渲染后的界面文字）。可在面板中固定阿拉伯语、English 或 简体中文；DSH 切换语言后无需刷新即可跟随。面板方向随语言切换。**浅色**主题下，文件夹聚合徽章使用各主题的 `--dsh-st-agg-*` 颜色，白色胶囊上的文字保持可读（`rgb(29,78,216)` 于 `rgba(37,99,235,.14)` 上）。

## 徽章：总数、等待数、进度

- **总数**取自 `group.sessionCount`（应用自己的数字，已排除归档）。
- **等待数**（徽章内的小琥珀数字）来自该工作区**全部**会话：`list.byId` + `workspaces[].sessionIds`，依据 `userQuestions.active` 或 `data-state="warning"`；因此**折叠文件夹也会被正确统计**（1.6.0 的限制已解决）。
- **进度环**仅在会话有 `goal` 时绘制（`roundsStarted / maxGoalRounds`，或 `phase === "complete"`）。DSH 没有通用的「任务完成度」字段，我们不编造数字。
- 点击徽章可展开/折叠该文件夹（点击自然落到应用自己的行处理函数）。

## 快速置顶

悬停文件夹或会话时出现图钉按钮。置顶项进入树上方的吸顶条，带状态圆点和文件夹数量。点击文件夹芯片会展开并闪烁该行；点击会话芯片会**直接打开该会话**。每个芯片有 × 取消置顶。文件夹行的图钉**始终显示在计数徽章之后的右边缘**（不随悬停出现/消失），应用自身的操作按钮（⋯/+）保留固定空间，因此悬停时标题不会跳到中间。会话行的图钉在悬停时出现；在 **DSH 0.3.0+** 上它加入应用原生的悬停操作条，作为与 ⋯、归档、原生置顶相邻且同为 24px 的按钮，既不遮挡任何原生操作，也不在静止时占用空间；不支持该操作条的旧版宿主则回退到行边缘（与会话行中的其它插件星标共存时自动让位，`:has()`）。这是**我们自己的快捷列表**：不改动 DSH 原生置顶（`rowState.pinnedSessionIds`），也不重排 React 树。**harmony** 模式下若同一行已有其它计数徽章，我们不再添加。

## 会话状态

先读应用自己的 `[data-state]`，再退回 React fiber（`running` / `completed` / `pendingInteraction`），最后读 `byId`（`userQuestions.active`）。优先级：当前行（蓝色底 + 3px 边）→ 等待 → 运行 → 完成 → 闲置。「完成后未打开」镜像到 `sessionStorage`（键 `dsh-st-done-v1`）：刷新后保留、点击/选中即清除、不跨标签页。年龄取自 `updatedAt`，超过 24 小时显示暗绿（`dsh-st-done-stale`）。

![状态图例](assets/states.png)

**橙色不是项目类型。** 当文件夹中有会话**等待你处理**时，文件夹图标与徽章变为琥珀色；有会话正在运行时变为蓝色；否则保持**中性石板灰**——空闲文件夹与运行中文件夹的颜色不同。**整行背景不会变色。**

**徽章外的蓝色圆环**不是选中或运行状态，而是**任务进度**（`goal`）：按 `roundsStarted/maxGoalRounds` 绘制，`phase=complete` 为 100%；悬停提示会写明（"任务进度 100%"）。目标完成（100%）后圆环消失，悬停提示仍会显示进度。没有 goal 就没有圆环。 悬停文件夹行会显示同样的提示（"等待你处理：n/m 个会话"）。
## 性能

两层各一个 150ms 防抖的 `MutationObserver`，并过滤自身变更；轻量轮询（计数 1.5s / 状态 1.2s）在页面隐藏时暂停；每轮只读一次 `byId`；仅在值真正变化时写入。会话行保持 32px：边缘与引导线都是内阴影和伪元素，不改变布局。

## 刻意不做

无网络、页面不读文件、无权限（`permissions.network = []`）。不改变方向（左边缘是物理方向而非逻辑方向）。不增加固定行高。不加红色「错误」（应用从未为会话暴露该状态）。不修改应用状态：不做原生置顶、不程序化折叠、不重排——交互只是转发用户本可完成的点击。

## 工作原理

唯一通道：`webserver/index-inject`。每次 HTML 请求时，入口从磁盘读取 `lib/sheet.css`、`lib/count.js`、`lib/status.js` 并以 splice-then-push 守卫推入，因此较新的 fiber 胜出，修改后刷新页面即可生效，无需重新构建或重启。选择器只匹配 CSS Modules 哈希名中固定的部分。数据来自 `SessionTree` fiber：`list.byId`、`workspaces[].sessionIds`、`rowState.archivedSessionIds`，以及行内的 `group.sessionCount`。

调试钩子：`window.__DST_UI__`（`version` / `settings()` / `setSettings()` / `exportSettings()` / `importSettings()` / `refresh()`）与 `window.__DST_STATUS__.get(sessionId)`。

## 从 1.6.0 升级

1.8.2 沿用同一个包名（`dsh-sidebar-tint`），因此没有改名步骤——直接安装/更新即可：

```bash
dsh plugin --profile desktop add dsh-sidebar-tint
```

1.7/1.8 测试版写入 `dsh-sidebar-status.settings.v1` 的设置会被读取一次，然后保存到 `dsh-sidebar-tint.settings.v1`；旧键仅作迁移回退。

## 构建

```bash
npm run build   # 把 src/sheet.css、src/count.js、src/status.js 嵌入 lib/index.mjs
npm pack        # prepack 会执行构建
```

## 许可证

MIT
