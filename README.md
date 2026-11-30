# Interactive Course

一台共用播放器，把已有课件和讲解变成可以跟着时钟翻页、看字幕、在播放器里做题的交互课程。选课和播放器都固定在一屏里，页面本身不滚。

线上演示（只用 http）：<http://101.33.230.189/course/>

仓库：<https://github.com/shilohjun/interactive-course>

说明文档从 [`docs/README.md`](docs/README.md) 进。一页说明初稿在 [`docs/one-pager.md`](docs/one-pager.md)。

## 现在上架的课

货架来自 [`public/course/course.json`](public/course/course.json)。

| 课 | 状态 | 内容 |
| --- | --- | --- |
| Speyer 1a · Math 214（密歇根，David E. Speyer） | 可进入 | 约 14:01，11 页，6 章，110 句英文字幕（其中 10 句带示例中文）。含探索小样「局部近似线性」。 |
| Lecture 10 · Multimodal LLMs（港中深 CSC5051，Benyou Wang） | 可进入 | 官方范例课包。约 1:47:16，134 页，9 章，940 句中英字幕，沿用官方逐句时间轴。 |
| MAT3007（港中深，Rui Chen） | 准备中 | 只能在货架上看到封面。完整课包还没有。封面第一页已获公开许可。 |

## 目录

```text
src/            React 应用：选课货架、播放器、探索小样
public/course/  课包与课程索引（JSON、页图、PDF、海报）。进 git
public/media/   讲课录像。不进 git，由 scripts/fetch-media.sh 拉到本地或部署机
data/           翻页点、校对词表、检查点题面
scripts/        拉录像、转写、切句、页图、合并检查点
deploy/         只服务本项目的 nginx 片段、systemd 单元、部署脚本
docs/           当前说明和保留的历史稿。索引见 docs/README.md
e2e/            Playwright 端到端
samples/        已公开的原始课件。MAT3007 完整 PDF 在 samples/mat3007-slides18/，该目录被 gitignore
.cursor/skills/ 两份可复用的 Cursor 项目技能。见下方「助手技能」
详细设计.md      设计史。现行行为以本 README 和 docs/one-pager.md 为准
```

不要提交 `node_modules/`、`dist/`、`.cache/`、`test-results/`、`tools/`、`.taste-skill/`、`internal/`、根目录的 `HANDOFF.md`，以及任何 mp4、`.env` 或密钥。规则在 [`.gitignore`](.gitignore)。

## 助手技能

仓库里放了两份可复用的助手技能，跟代码一起提交，给 Cursor 用。打开本仓库时，[`.cursor/skills/`](.cursor/skills/) 里的项目技能就可以用。任务对得上哪一份，助手按那份 `SKILL.md` 做。

- **做课包**：[`.cursor/skills/build-lecture-pack/SKILL.md`](.cursor/skills/build-lecture-pack/SKILL.md)。往播放器里加一讲，或把一讲做完：课包要有货架条目、带时间的字幕、页图和录像，检查点、探索小样或区域高亮可以选做。
- **部署**：[`.cursor/skills/deploy-interactive-course/SKILL.md`](.cursor/skills/deploy-interactive-course/SKILL.md)。把本地预览和/或线上 `/course` 更新到指定的 git 提交。合并之后要发布、重新部署或同步这门课，也用这份。

部署这份只给已经能用提交者那台 Windows 电脑、也能连上课程服务器的人。里面没有密码，也没有密钥。

## 安装、运行、测试

需要 Node 20+ 和 npm。重建字幕或页图时才需要 Python 3.10+、ffmpeg。

```bash
npm ci
npm run dev      # http://localhost:5174/course/
npm test         # Vitest
npm run e2e      # Playwright。需要 public/media/ 里的录像；没有录像时，视频缺失那条用例仍然可以走
npm run build    # 产物在 dist/，base 固定为 /course/
```

开发服务器只听 `localhost`。5174 上如果还挂着旧的 Vite，先停掉再开，否则浏览器会拿到旧的 CSS。

布局、抽屉和 Highlights 合入之后，单元和组件测试约 116 个，Playwright 约 18 条。以你本机 `npm test` 和 `npm run e2e` 的输出为准。

没有录像时播放器会显示 “Video unavailable”。幻灯片和字幕仍然可用。录像不要放进 git：

```bash
bash scripts/fetch-media.sh
```

脚本把 `public/media/speyer-1a.mp4` 和 `public/media/lecture-10.mp4` 拉到本地并校验 SHA-256。Lecture 10 是九段官方章节录像拼成的一条。若本机设置了 `HTTPS_PROXY` 且代理握不上手，对这次下载 `unset HTTPS_PROXY`，或给 curl 加 `--noproxy '*'`。

## 播放器

路由：`/course/#/` 选课，`/course/#/lecture/speyer-1a`，`/course/#/lecture/lecture-10`。

媒体的 `currentTime` 是唯一时钟。翻页、当前字幕和章节都从它推导。点字幕、点章节、点胶片条或上一页/下一页都会 seek，然后再对齐。空格播放或暂停，方向键翻页，倍速 1× / 1.25× / 1.5×。进度记在 `localStorage`。

顶栏可以一键切三种一屏布局，选择记在 `localStorage`：

- `Slides`（默认）：课件铺满主舞台，仍可拖动、缩放。讲课视频是可拖动、可缩放的小窗，从 More 打开。`<video>` 一直挂着，关窗不打断时钟。
- `Video`：录像铺满主舞台，课件缩成小窗。翻页和区域红框仍跟着当前句。点胶片条或课件缩略帧仍会 seek。
- `Side by side`：录像和课件并排，中间分隔条可拖。底部字幕保持一条，不占主舞台。

旁边的 `Highlights` 控制区域红框，默认开着，同样记在 `localStorage`。关掉之后三种布局都不再画红框。

右侧抽屉放 Chapters、Transcript、Questions、Tutor、Notes。桌面默认打开 Transcript；窄屏默认收起，只留一条窄轨。展开时主舞台让出宽度，页面不滚。More 里有 Lecture video、Info、Lens、Guided tour、Recap。Info 里有 PDF、署名和「一个时钟」的说明。

底部胶片条点页即跳。长课只挂当前页附近 12 帧（Lecture 10 如此）。Speyer 一共 11 页，所以 11 帧都在。

课件板在 `Slides` 布局默认同比例贴合。拖动可移动，右下角可缩放，`Fit` 回到贴合。位置按讲座记在 `localStorage`。

检查点叠在课件上，不打开新标签，也不跳到外部站点。选错只显示该选项的提示，选对才给一句解释。题面在 `data/checkpoints/<lecture>.json`，由 `scripts/apply_checkpoints.py` 合并进课包。Speyer 1a 有 3 题，Lecture 10 有 4 题。

探索小样「局部近似线性」在 Speyer 第 6 页。打开时暂停，关闭后回到原秒。

页级高亮一直都在：当前页和当前句跟着时钟走。一句字幕还可以带 `highlight: { slide, ref }`。`Highlights` 开着时，播放器只在 `transcript.highlights` 里能解析到该页的区域框时，才在当前可见的课件上画红框。Speyer 1a 和 Lecture 10 都还没有区域数据，所以这两讲仍然只翻页、高亮当前句。数据格式写在 [`docs/NEW_FEATURES.md`](docs/NEW_FEATURES.md)。

## Tutor 的 Key

Tutor 用读者自己的 DeepSeek Key。Key 只存在这台浏览器的 `localStorage`，键名是 `deepseek-api-key`。不进仓库，不进 `dist`，只发给 `api.deepseek.com`。没有 Key 时面板只显示填写卡，看课不受影响。面板里的 “Forget key on this device” 会清掉它。

## 课包

```text
public/course/course.json
public/course/lectures/speyer-1a/     meta.json、transcript.json、slides/、slides.pdf、poster.jpg
public/course/lectures/lecture-10/    同上，134 页
public/course/lectures/mat3007/slides/01.webp
public/media/*.mp4                    不进 git
```

`transcript.json` 的一句是 `{ start, end, slide, text, text_zh?, chapter? }`，时间单位是秒。没有 `text_zh` 的句子只显示英文。Lecture 10 的中文来自官方时间轴。Speyer 1a 没有官方中文稿，110 句里现有的 10 句中文只是示例，不要用机器翻译把其余句子补上。`scripts/translate_cues.py` 留在仓库里，但不是 Speyer 1a 的交付步骤。

换一套课包就可以上新课，不必改播放器。播放器不关心媒体是官方录像还是以后的 TTS。

## 内容流水线

```bash
bash scripts/fetch-media.sh
python scripts/build_lecture10_pack.py

ffmpeg -i public/media/speyer-1a.mp4 -vn -ac 1 -ar 16000 -c:a pcm_s16le .cache/speyer-1a.wav
KF_DUPLICATE_LIB_OK=TRUE python scripts/transcribe.py .cache/speyer-1a.wav .cache/asr.json medium.en
python scripts/build_cues.py .cache/asr.json data/speyer-1a.timeline.json \
  public/course/lectures/speyer-1a/transcript.json .cache/cues.md
python scripts/slides_to_webp.py samples/speyer-1a/Lecture1a.pdf \
  public/course/lectures/speyer-1a/slides 1440
python scripts/apply_checkpoints.py
```

Speyer 的翻页点在 `data/speyer-1a.timeline.json` 的 `slideStarts`：`[0, 33, 73, 107, 115, 167, 271, 399, 463, 631, 726]`。校对词表在同一文件的 `fixes` 里。重跑 `build_cues.py` 或 `build_lecture10_pack.py` 之后要再跑 `apply_checkpoints.py`；Lecture 10 的打包脚本写盘时也会带上检查点。

## 部署

部署由人执行。脚本只把本项目同步到 `/opt/interactive-course/current/`，不要改同一台机器上其他站点的反代。

1. `bash deploy/deploy.sh user@101.33.230.189`。脚本会 `npm ci`、拉视频、构建，再 rsync。
2. 把 [`deploy/nginx-course.conf`](deploy/nginx-course.conf) 放进现有的 `server {}`，`nginx -t && systemctl reload nginx`。只增加 `/course`。
3. 安装 [`deploy/course.service`](deploy/course.service)，`systemctl enable --now course`。服务只听 `127.0.0.1:5174`。
4. 打开 <http://101.33.230.189/course/>，按 [`docs/demo-script.md`](docs/demo-script.md) 走一遍。

`/course` 必须 301 到 `/course/`。构建的 `base` 固定为 `/course/`。

## 署名

- Speyer Math 214 的材料是公开的，但没有 Creative Commons 声明。使用时署名并链回课程页和原视频，不暗示官方授权。
- Lecture 10 使用已公开的课件、讲稿时间轴和 AI 讲解录像，署名并链回[原讲页](https://nlp-course-cuhksz.github.io/lecture10.html)。不克隆教师声线。录像不进仓库。
- MAT3007 `slides18` 已获 2026-11-27 的公开许可。现在只放第一页做封面，署名 Rui Chen / CUHK-Shenzhen，不声明 CC 许可。

## 已知限制

- Speyer 字幕是转写后逐句校对的。数学符号写成文字，个别句子会在翻页处断开。没有官方中文稿。
- 两讲都没有区域框数据，演示时看不到红框。播放器已经会画：一句字幕的 `highlight.ref` 对上 `transcript.highlights` 里的框，且顶栏 `Highlights` 开着，才会画在当前页上。三种布局都一样。
- MAT3007 完整课包还没有。
- 移动端能用。窄屏默认收起右侧抽屉，只留窄轨；展开后主舞台让出宽度，页面不滚。
- 一屏依赖 `100dvh`。不支持 `dvh` 的旧浏览器用 `height: 100%`。
