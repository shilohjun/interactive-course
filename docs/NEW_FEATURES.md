# 新增功能使用说明

## 0.1 关键节点练习题（checkpoints）

### 功能
- 到指定页时，课件板左下角出现一道选择题。
- **选错**：只显示该选项自己的 `hint`（一条更具体的反问），**不揭答案**，可以继续选。
- **选对**：显示一句 `explain`，锁定选项，并给出「Ask the tutor why」把这道题直接交给 Tutor。
- 练习全部在播放器内完成，没有外链、不打开新标签、不跳转到外部答疑站。
- 右上角 `×` 关掉，当次浏览不再弹。

### 数据
`data/checkpoints/<lecture-id>.json`，合并进课包：

```bash
python scripts/apply_checkpoints.py            # 全部
python scripts/apply_checkpoints.py speyer-1a  # 只跑一讲
```

每题的形状：

```json
{
  "after_slide": 2,
  "prompt": "Which of these is a linear equation?",
  "options": [
    { "text": "5x + 3y + z = 7", "correct": true },
    { "text": "x² + y = 1", "hint": "One variable is raised to a power other than the first." }
  ],
  "explain": "Each variable appears to the first power times a constant.",
  "ask": "Why exactly does the term x·y stop an equation from being linear?"
}
```

校验在 `scripts/apply_checkpoints.py` 与 `src/lib/content.test.ts` 两处：页数范围内、恰好一个正确答案、每个错误选项必须有 hint、同一讲不重复占用同一页。

## 0.2 苏格拉底式问答（Tutor 面板）

### 功能
- 右侧面板第四个 tab：Chapters / Transcript / **Tutor** / Info。
- 按当前页 + 播放头前后各 4 句字幕回答，只给提示与反问。
- 流式输出，可 `Stop`；对话在同一讲内切换面板不丢，换讲清空。
- 关键报错分开处理：Key 被拒（可「Change key」）、余额不足、请求过频、网络不通。

### Key 怎么处理
- 读者在面板里填自己的 DeepSeek Key，存 `localStorage` 的 `deepseek-api-key`。
- **不进仓库、不打进构建产物**（打进 `dist` 就等于随服务器公开）；只发给 `api.deepseek.com`。
- `src/lib/tutor.ts`：`readApiKey` / `saveApiKey` / `looksLikeApiKey`（粗校验 `sk-…` 形状，省一次无效往返）。

### 提示词与上下文
- `buildSystemPrompt`：讲题 / 课程 / 讲者 / 当前页 / 当前章节 + 六条行为约束（不给答案、90 词内、结尾一问、以字幕为准、错了要点名具体误解、学生坚持要答案两次才给一句关键思路）。
- `buildContextMessage`：只带播放头前后各 4 句字幕和本页附近已有的练习题，避免整包上传。
- 两者都是纯函数，`src/lib/tutor.test.ts` 覆盖（窗口截断、越界钳制、空字幕、远端 checkpoint 不混入）。

### 回归保护
- `e2e/tutor.spec.ts`：答错→提示→再答对→解释→交给 Tutor；带 Key 的流式回答（用 `page.route` 拦截，断言 Authorization、model、system 提示里带讲题与「Never hand over the final answer」）；401 报错文案；无 Key 时只显示填写卡。

## 0.3 区域级高亮（说到哪，框到哪）

### 功能
- 时钟仍决定当前页和当前句（页级高亮不变）。
- 当前句若带 `highlight`，且课包里有同名区域，课件上叠一个红框，跟着这一句出现、下一句消失。
- 没有 `highlights`、ref 对不上、框超出页面、或框属于另一页时，什么都不画，播放器照常翻页。
- 红框不吃点击，拖动课件、放大镜和练习卡都还能用。

### 数据
设计里预留的是引用，不是坐标。几何放在课包的可选目录里，坐标是相对页图的 0–1 比例（左上角为原点）：

```json
{
  "cues": [
    {
      "start": 12.4,
      "end": 18.0,
      "slide": 3,
      "text": "A linear equation looks like this.",
      "highlight": { "slide": 3, "ref": "formula-linear-eq" }
    }
  ],
  "highlights": [
    { "ref": "formula-linear-eq", "slide": 3, "x": 0.12, "y": 0.34, "w": 0.5, "h": 0.12 }
  ]
}
```

当前 Speyer 1a 与 Lecture 10 都没有区域数据，也不要填假框。播放器只在数据存在时画。

## 0. 可自由摆放的课件板

### 功能
- **默认**：贴合居中，跟着窗口和面板自动缩放到刚好放下，行为与之前一致。
- **移动**：直接在课件板上按住拖动（鼠标或手指）。板面光标是 `grab`。
- **缩放**：拖右下角手柄。宽高锁定课件自身比例，最小宽 240px，最大到板区边界。
- **贴合**：右上角 `Fit` 回到自动贴合，并清掉记住的位置。
- **边界**：不会拖出板区的留白，窗口或侧栏变化时会自动收回可见范围。
- **位置记忆**：按讲座分别存 `board-box:<lectureId>`，重开同一直播仍在同一位置。
- **键盘**：板获得焦点后，`Shift + 方向键` 移动、`Alt + 方向键` 缩放；方向键本身仍归翻页。

### 结构
- `src/player/BoardFrame.tsx` — 拖动/缩放/记忆的容器，包住 `SlideStage` 与叠在板上的练习卡。
- `SlideStage` 在图片加载后回报原始宽高，供 `ratio` 锁定比例。

### CSS 类
- `.board-wrap` / `.board-wrap--floating` — 贴合态 / 浮动态
- `.board-grip` — 左上角页码提示（hover 或浮动时显示）
- `.board-fit` — 右上角回到贴合
- `.board-resizer` — 右下角缩放手柄

---

## 1. 可拖动调整的视频窗口

### 功能
- 点击顶部 "Lecture video" 按钮打开视频窗口
- **默认位置**：板区右上角（不遮住 Transcript 面板）
- **拖动**：按住视频窗口顶部标题栏拖动到任意位置
- **调整大小**：拖动右下角的调整手柄
  - 保持 16:9 比例
  - 最小尺寸：160×90
  - 最大尺寸：480×270
- **边界约束**：自动防止拖出视口
- **位置记忆**：关闭后重新打开会恢复上次位置和尺寸（存储在 localStorage）
- **元素常驻**：窗口隐藏时 `<video>` 仍挂载，它就是这节课的时钟，开关窗口不打断播放。

### CSS 类
- `.video-float` - 主容器（fixed 定位）
- `.video-float__head` - 标题栏（可拖动区域，cursor: grab）
- `.video-float__resize-handle` - 右下角调整手柄（16×16px）

---

## 2. 中英双语字幕切换

### 功能
- **三种模式**：
  - EN（仅英文）
  - 中（仅中文）
  - 双语（英文在上，中文在下）
- **两个切换位置**：
  1. 底部字幕条右侧
  2. 右侧 Transcript 面板顶部
- **语言偏好记忆**：存储在 localStorage，下次打开恢复

### 数据格式
字幕文件 `transcript.json` 中的 `cues` 数组，每个 cue 对象新增可选字段 `text_zh`：

```json
{
  "cues": [
    {
      "start": 4.27,
      "end": 12.99,
      "slide": 1,
      "text": "Hello, welcome to math 214...",
      "text_zh": "你好，欢迎来到数学214...",
      "chapter": "what-is"
    }
  ]
}
```

### 生成中文字幕

**已经有的**：官方范例 Lecture 10 的双语字幕来自官方时间轴，`scripts/build_lecture10_pack.py` 直接把中文写进 `text_zh`，不需要调任何 API，也不需要 key。

**需要新翻的**（例如 Speyer 1a 全片）：用 DeepSeek 批量翻译。

**前置条件**：
```bash
pip install openai
export DEEPSEEK_API_KEY=sk-xxx  # 或在 Windows: $env:DEEPSEEK_API_KEY="sk-xxx"
```

**运行翻译**：
```bash
python scripts/translate_cues.py \
  public/course/lectures/speyer-1a/transcript.json \
  public/course/lectures/speyer-1a/transcript.json
```

脚本会：
1. 读取现有 `transcript.json`
2. 调用 DeepSeek API 批量翻译（每批 10 条）
3. 为每个 cue 添加 `text_zh` 字段
4. 保存回原文件（或指定的输出文件）

**参数**：
- 温度：0.3（稳定翻译）
- 批次大小：10 条/次
- 模型：`deepseek-chat`

**示例输出**：
```
Translating 171 cues...
Batch 1/18... ✓
Batch 2/18... ✓
...
Translated transcript saved to public/course/lectures/speyer-1a/transcript.json

Sample translations:
[1] EN: Hello, welcome to math 214 applied linear algebra...
    ZH: 你好，欢迎来到数学214应用线性代数...
```

### UI 组件更新
- `src/lib/captions.ts` - 新增字幕文本提取逻辑
- `src/player/Captions.tsx` - Transcript 面板支持语言切换
- `src/player/PlayerView.tsx` - 底部字幕条支持双语显示
- `src/types.ts` - Cue 类型添加 `text_zh?: string`

---

## 3. 本地测试

```bash
# 1. 启动开发服务器
npm run dev  # http://localhost:5174/course/

# 2. 打开浏览器
# - 进入 Speyer 1a 播放器
# - 点击 "Lecture video" 测试拖动和调整大小
# - 点击字幕条右侧的 "EN / 中 / 双语" 按钮测试切换
#   （如果还没有中文字幕，只会显示 EN 按钮）

# 3. 生成中文字幕后刷新页面，三个按钮都会出现
```

---

## 4. 文件清单

**新增文件**：
- `scripts/translate_cues.py` - DeepSeek 翻译脚本
- `src/lib/captions.ts` - 字幕文本处理工具函数
- `src/player/BoardFrame.tsx` - 课件板的拖动/缩放/贴合/记忆
- `e2e/board.spec.ts` - 板的拖动缩放、位置记忆、视频窗口的端到端用例

**修改文件**：
- `src/types.ts` - Cue 类型添加 `text_zh`
- `src/player/SlideStage.tsx` - 回报课件原始宽高，禁用图片原生拖拽
- `src/player/PlayerView.tsx` - 用 `BoardFrame` 包住板；双语字幕与语言状态
- `src/player/VideoPane.tsx` - 可拖动调整的窗口；默认落位板区右上角；元素常驻
- `src/player/Captions.tsx` - 添加语言切换 UI
- `src/styles.css` - 板/视频窗口的手柄样式、字幕语言按钮

---

## 5. 下一步

- [ ] 运行翻译脚本生成 speyer-1a 的完整中文字幕（现在只有前 10 句示例）
- [ ] 手机端实际触摸验证（拖动板面、双指缩放暂未支持）
- [ ] 为 MAT3007 课程也生成中文字幕

---

## 6. 技术细节

### 拖动实现
- 使用 Pointer Events API（支持触摸和鼠标）
- `setPointerCapture` 确保拖动时鼠标移出窗口仍然跟随
- 实时计算边界约束，防止拖出视口

### 课件板的坐标与边界
- `box` 为 `null` 时板走正常流布局（贴合居中）；一旦拖动或缩放就写入显式矩形，变成浮动态。
- 开始拖动时用 `getBoundingClientRect` 反算当前贴合位置，因此第一次拖动不会跳变。
- 坐标相对板区（`.board-area`）的 padding box，上下左右都留出板区自身的内边距，所以板不会贴到窗口边。
- 缩放锁课件比例：`ratio` 来自 `SlideStage` 上报的图片原始宽高（首次加载后固定）。
- 窗口尺寸或侧栏变化时，用 `ResizeObserver` + `resize` 把矩形收回可见范围。
- 拖动过程中的写入只在 `pointerup` 落盘，避免每帧写 `localStorage`。

### 调整大小实现
- 拖动右下角时同时考虑 dx 和 dy（取最大值）
- 锁定 16:9 比例（先用 width 计算 height，然后检查是否超限）
- 调整大小时如果新尺寸会导致窗口超出视口，自动调整位置

### 字幕切换实现
- `CaptionLang` 类型：`"en" | "zh" | "both"`
- 存储在 localStorage 的 `caption-lang` 键
- 双语模式下在 Transcript 面板中用 `<br>` 和 `.cue__text--secondary` 样式区分两行
- 底部字幕条用两个 `<p>` 标签，第二个带 `.caption__text--secondary` 样式

### 样式细节
- 语言切换按钮组用 `.caption__lang-switch` 包裹，背景色 `var(--mat)`
- 活动按钮用 `.is-active` 类，背景色 `var(--surface)`，文字色 `var(--accent)`
- 视频窗口添加 `box-shadow: 0 4px 12px rgba(0,0,0,0.15)` 提升层次感
- 调整手柄在 hover 时改变不透明度和背景色，提供视觉反馈

### 回归保护
- `e2e/board.spec.ts` 覆盖：贴合开局 → 缩放 → 拖动 → 再缩放 → `Fit` 复位、重载后位置记忆、视频窗口默认落位与缩放。
- 视频窗口隐藏时 `<video>` 必须仍然挂载——它同时是时钟，`e2e/player.spec.ts` 第一条用例（不开视频窗口也能播放并推进时间）守着这一点。
