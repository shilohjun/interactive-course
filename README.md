# Interactive Course

一台共用播放器，把已有课程材料变成可以讲解、同步翻页、随时提问的交互课程。当前可演示的课：**University of Michigan Math 214 · Lecture 1a**（Speyer），以及官方范例课包 **CUHK-Shenzhen NLP Lecture 10 · Multimodal LLMs**。选课和播放器都固定在一屏内，页面不滚。

- 设计说明：[`详细设计.md`](详细设计.md)（§12 为第二轮确认，§13 为 2026-11-27 晚确认的一屏 B 方案）
- 实现计划：[`docs/superpowers/plans/2026-11-27-interactive-course-monday.md`](docs/superpowers/plans/2026-11-27-interactive-course-monday.md)
- 构建日志：[`docs/build-log.md`](docs/build-log.md)
- 周一演示脚本：[`docs/demo-script.md`](docs/demo-script.md)
- 一页说明初稿：[`docs/one-pager.md`](docs/one-pager.md)

## 现在能做什么

- **选课** `/course/#/`：一屏三张封面，中间放大；左右箭头 / ← → 切课，点两侧封面把课移到中间。
  - Speyer 1a 与官方范例 Lecture 10 可进；MAT3007 标 `In preparation`，可居中但不能进。
  - About/署名用右上角小面板打开，切课后面板跟着当前课。
- **播放器** `/course/#/lecture/speyer-1a`、`/course/#/lecture/lecture-10`：课件当板，底部一条当前字幕 + 时间标尺 + 播放控制。
  - 媒体 `currentTime` 是唯一时钟；自动翻页、字幕高亮、章节状态都从它推导。
  - 右侧抽屉默认打开 Transcript（桌面）；窄屏默认收起，只留一条窄轨。轨上可切 Chapters / Transcript / Questions / Tutor / Notes，展开时主舞台让出宽度，页面不滚。
  - **三种布局**，顶栏一键切换，选择记在 `localStorage`：`Slides`（默认，课件为主，录像是可拖动小窗）、`Video`（录像铺满，课件缩成小窗，翻页和区域红框仍跟当前句）、`Side by side`（并排，中间分隔条可拖）。旁边的 `Highlights` 可关掉区域红框，默认开着，同样记在 `localStorage`。底部字幕保持一条，不占主舞台。
  - 手动翻页、点章节、点字幕都会 seek 到对应起点，seek 后页码与字幕重新对齐。
  - 英文逐句字幕、点句跳转、当前句滚动高亮；1× / 1.25× / 1.5×；上一页/下一页；空格与方向键。
  - **Lecture 10 自带中英双语字幕**（940 句全部有中文，来自官方双语文稿），打开即可切 `EN / 中 / 双语`；Speyer 1a 目前是英文，中文需跑 `scripts/translate_cues.py`。
  - **课件板可自由摆放**：默认贴合居中；拖动板面移动，右下角手柄缩放（锁课件比例），右上角 `Fit` 回到贴合。位置按讲座记在 `localStorage`；键盘 Shift+方向键移动、Alt+方向键缩放。
  - **字幕语言可切**：`EN` / `中` / `双语`，底部字幕条与 Transcript 面板各一组按钮；中文由 `scripts/translate_cues.py` 生成，缺翻译时该按钮不出现。
  - **官方录像可拖动缩放**：默认浮在板区右上角（不遮 Transcript），拖标题栏移动，右下角手柄调大小；位置与尺寸同样记忆。
  - **关键节点有小练习题**：课件板左下角出现一道选择题；选错只给针对该选项的提示，不揭答案，可以再选；答对才给一句解释。题面存在 `data/checkpoints/<lecture>.json`。
  - **苏格拉底式问答**：右侧 `Tutor` 面板，按当前页与前后几句字幕回答，只给提示和反问，不给最终答案。用读者自己的 DeepSeek Key，在浏览器里填、存在 `localStorage`，不进仓库也不进构建产物。
  - 进度存 `localStorage`，重新打开会回到上次位置。
- 练习全部留在播放器里：不再跳转到外部步步解，也不再有外链题卡。卡片右上角 `×` 可关掉，当次浏览内不再弹出（刷新后恢复）。
  - Info 面板里有 PDF 下载、完整署名与「一个时钟」说明。
- **探索小样**「局部近似线性」：拖动切点、显示切线与误差、放大窗、Zoom in / Reset；打开时暂停主媒体，关闭后回到原秒并恢复播放。

## 本地运行

需要 Node 20+（本机用 Node 24）、npm、Python 3.10+（只在重建内容时需要）。

```bash
npm ci
npm run dev          # http://localhost:5174/course/
npm run build        # 产物在 dist/，base 为 /course/
npm test             # Vitest：时间轴、存储、组件、课包校验
npx playwright test  # 端到端：同步、练习、探索小样、视频缺失降级、板的拖动缩放
```

开发服务器只监听 `localhost`；如果要用 `127.0.0.1` 访问，请用 `localhost` 或自行加 `--host`。如果 5174 已被旧进程占用，先停掉旧的 Vite 再起，避免浏览器拿到旧 CSS。

## 课包结构

```text
public/course/course.json                     # shelf：三张卡片、封面文案、来源与署名
public/course/lectures/speyer-1a/
  meta.json                                   # 标题、来源、许可说明、章节、页数
  transcript.json                             # cues + exercises + explorables
  slides/01.webp … 11.webp                    # 按页导出的图
  slides.pdf                                  # 课件原件（公开材料，带署名）
  poster.jpg                                  # 视频首帧，播放器占位
public/course/lectures/lecture-10/            # 官方范例课包，署名并链回原讲页
  meta.json
  transcript.json                             # 中英双语字幕（940 句，官方逐句时间轴）
  slides/01.webp … 134.webp
  slides.pdf
  poster.jpg
public/course/lectures/mat3007/slides/01.webp # 只放 slides18 第一页（公开已获许可）
public/media/speyer-1a.mp4                    # 不进 git，部署前拉取
public/media/lecture-10.mp4                   # 不进 git，由九段官方章节录像拼接
```

`transcript.json` 的字幕字段是 `{ start, end, slide, text, text_zh?, chapter? }`（秒）。`text_zh` 可以缺省——缺省时该讲只显示 `EN`；一旦有中文，`中` 与 `双语` 按钮自动出现。播放器不关心媒体是官方录像还是 TTS，换一套课包就能上新课。

## 内容流水线

```bash
# 1. 拉官方录像到 public/media/，并校验 SHA-256（仓库只留脚本，不留视频）
bash scripts/fetch-media.sh

# 1b. 官方范例 Lecture 10 课包（页图、双语字幕、meta、course.json 卡片）
python scripts/build_lecture10_pack.py

# 2. 抽 16 kHz 单声道音频（需 ffmpeg；imageio-ffmpeg 也可）
ffmpeg -i public/media/speyer-1a.mp4 -vn -ac 1 -ar 16000 -c:a pcm_s16le .cache/speyer-1a.wav

# 3. Whisper 转写（CPU int8，medium.en；词级时间戳）
KF_DUPLICATE_LIB_OK=TRUE python scripts/transcribe.py .cache/speyer-1a.wav .cache/asr.json medium.en

# 4. 按画面翻页点切句并生成 transcript.json
python scripts/build_cues.py .cache/asr.json data/speyer-1a.timeline.json \
  public/course/lectures/speyer-1a/transcript.json .cache/cues.md

# 5. 课件页图（可选，已提交）
python scripts/slides_to_webp.py samples/speyer-1a/Lecture1a.pdf \
  public/course/lectures/speyer-1a/slides 1440

# 6. 自己写的中文翻译（Lecture 10 不需要，官方稿已带中文）
python scripts/translate_cues.py <in.json> <out.json>   # 需 DEEPSEEK_API_KEY
```

如果你的机器上挂着本地代理（`HTTPS_PROXY`），`scripts/fetch-media.sh` 里的 `curl` 可能因为代理节点不通而握手失败；此时 `unset HTTPS_PROXY` 或给 curl 加 `--noproxy '*'` 即可直连。

## 练习题与苏格拉底式问答

### 练习题（`checkpoints`）

题面是内容不是代码，放在 [`data/checkpoints/`](data/checkpoints)：

```bash
python scripts/apply_checkpoints.py     # 合并进各讲的 transcript.json，并校验题面
```

脚本会检查：`after_slide` 落在页数内、每题恰好一个正确选项、每个错误选项都有 `hint`。任何一步改写了 `transcript.json`（`build_cues.py`、`build_lecture10_pack.py`）之后都要重跑一次；`build_lecture10_pack.py` 也会在写盘时自动带上。

答题逻辑在 `src/player/CheckpointCard.tsx`：选错 → 显示该选项的 `hint` 并允许再选；选对 → 显示 `explain`、锁定选项、给出「Ask the tutor why」。同一页既有练习题又有探索小样时会撞位置（都在板左下），`content.test.ts` 会拦下这种配置。

### Tutor 面板

- **Key**：读者自己在面板里填，存 `localStorage` 的 `deepseek-api-key`。不写进仓库、不打进 `dist`、只发给 `api.deepseek.com`。按 `Forget key on this device` 可清除。
- **模型**：`deepseek-chat`，流式输出（SSE），可中途 `Stop`。
- **发给模型的内容**：讲题、讲者、当前页、当前章节，加上播放头前后各 4 句字幕；不整包上传 900 多条字幕。
- **系统提示**里明确要求：不直接给最终答案、每次回复不超过 90 词、结尾只问一个问题、用学生所用的语言回答。
- **失败处理**：401 说 Key 被拒并给「Change key」，402 说余额不足，429 说太频繁，网络不通单独提示（本地代理会拦掉直连）。
- **成本**：每次提问约 1–2k 输入 token（上下文窗口固定），按 DeepSeek 现价每千次提问约几元人民币量级；不提问不花钱。

浏览器直连需要对方接口允许 CORS——`api.deepseek.com` 目前允许（预检回 `access-control-allow-origin: <你的 origin>`），换供应商前先验这一条，否则整块功能会静默失败。

翻页点来自逐帧比对（`scripts/detect_slides.py` 与 `scripts/inspect_frames.py`），当前值写在 `data/speyer-1a.timeline.json` 的 `slideStarts`：`[0, 33, 73, 107, 115, 167, 271, 399, 463, 631, 726]`。校对词表也在这个文件的 `fixes` 里，重跑不会丢。

Speyer 视频没有任何字幕轨，英文字幕由 Whisper 生成后逐句校对。已知少量自动切句仍会在幻灯片切换处断开，属可接受范围；课程页的页与句同步不受影响。

## 部署（人工执行）

部署由人执行。脚本只把本项目同步到 `/opt/interactive-course/current/`。

1. 构建机执行 `bash deploy/deploy.sh user@101.33.230.189`。脚本会 `npm ci`、拉视频、构建，然后 rsync 到 `/opt/interactive-course/current/`。
2. 在服务器上把 [`deploy/nginx-course.conf`](deploy/nginx-course.conf) 放进现有的 `server {}`，`nginx -t && systemctl reload nginx`。只新增 `/course`。
3. 安装 [`deploy/course.service`](deploy/course.service)，`systemctl enable --now course`。服务只监听 `127.0.0.1:5174`。
4. 打开 `http://101.33.230.189/course/`，按 [`docs/demo-script.md`](docs/demo-script.md) 走一遍。

`/course` 必须 301 到 `/course/`；构建 `base` 固定为 `/course/`。

## 署名与许可

- Speyer Math 214 的材料是公开的，但没有标准 Creative Commons 声明。本仓库与站点使用其 slides 和官方录像时**署名并链回**课程页与原视频，不暗示官方授权，也不改变原许可。
- 播放器的 Info 面板与每讲 `meta.json` 都带 instructor、课程页、原视频和「非官方转制」说明。
- MAT3007 `slides18` 已获夏郡 2026-11-27 公开许可；当前只放第一页作为封面，署名 Rui Chen / CUHK-Shenzhen，不声明 CC 许可；完整 slides 与课包在最终提交前再放。
- 公开仓库不存录像，只存 `fetch-media.sh` 与 SHA-256。
- Lecture 10 是官方范例课包：使用其已公开的课件、讲稿时间轴和 AI 讲解录像，署名并链回[原讲页](https://nlp-course-cuhksz.github.io/lecture10.html)，不克隆教师声线。录像不进仓库，由 `scripts/fetch-media.sh` 拉取后拼接。

## 已知限制

- 练习只在播放器内：`exercises`（外链题）两讲都是空数组，`ExerciseCard` 已删除；要恢复外跳得同时加数据与组件。
- Speyer 1a 的字幕是 Whisper 自动转写后校对的；个别数学符号（如 `f′(x₀)`）在字幕里写作文字形式。Lecture 10 的字幕直接来自官方双语时间轴，不含此问题。
- Speyer 1a 目前只有英文；前 10 句带示例中文。要全片中文字幕，跑 `scripts/translate_cues.py`（需 `DEEPSEEK_API_KEY`）。
- Lecture 10 没有配探索小样（`explorables` 为空数组），但有 4 道练习题；Speyer 1a 有 3 道（第 2、9、11 页）。
- Tutor 需要读者自备 DeepSeek Key 和一条能直连 `api.deepseek.com` 的网络；没有 Key 时面板只显示填写卡，不影响看课。
- 高亮默认是「页级」。一句字幕可以带预留的 `highlight: { slide, ref }`，播放器只在 `transcript.highlights` 里能解析到该页的区域框时才在课件上画出红框；没有区域数据的课（当前两讲都是）仍只翻页和高亮当前句。
- MAT3007 完整课包仍在准备中；现在只有公开许可的封面第一页。
- 移动端同样是一屏。窄屏默认收起右侧抽屉，只留窄轨；展开后主舞台让出宽度，而不是盖住整页。
- 一屏布局的前提是 100dvh；旧版浏览器不支持 `dvh` 时用 `height:100%` 兜底。

## 目录

```text
src/                 React 应用（选课 carousel、播放器、探索小样）
public/course/       课包与课程索引
data/                每讲的翻页点、章节、校对配置
scripts/             转写、切句、页图、抽帧、截图
deploy/              nginx 片段、systemd 单元、静态服务器、部署脚本
docs/                计划、构建日志、一页说明、演示脚本
e2e/                 Playwright 端到端
samples/             原始课件（MAT3007 完整 PDF 不进公开仓库，封面第一页除外）
```
