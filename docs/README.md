# 文档

现行产品以仓库根目录的 [`README.md`](../README.md) 和 [`one-pager.md`](one-pager.md) 为准。一页说明按 2026-12-01 整理，计入已合并的区域高亮（[#1](https://github.com/shilohjun/interactive-course/pull/1)）、文档整理（[#2](https://github.com/shilohjun/interactive-course/pull/2)）、播放器三种布局、右侧抽屉、Highlights 开关（[#3](https://github.com/shilohjun/interactive-course/pull/3)）、课包与部署技能（[#4](https://github.com/shilohjun/interactive-course/pull/4)），以及货架 Coming soon 占位（[#5](https://github.com/shilohjun/interactive-course/pull/5)）。

下面分两列。历史稿留下来，是为了能看当时怎么决定的。它们里面的「新标签打开练习」「胶片条还没做」「只要英文」描述的是当时，不是现在的播放器。

## 当前

| 文件 | 用途 |
| --- | --- |
| [`one-pager.md`](one-pager.md) | 一页说明初稿。申请方向、账单数字和部分人工时间标了「待补」，不要填估算。 |
| [`demo-script.md`](demo-script.md) | 2–3 分钟演示。练习在播放器内；胶片条已上线，长课只显示附近 12 帧。 |
| [`NEW_FEATURES.md`](NEW_FEATURES.md) | 已上线功能怎么用：检查点、Tutor、区域高亮与 Highlights 开关、三种一屏布局、右侧抽屉、可移动的板、视频小窗、字幕切换。 |
| [`build-log.md`](build-log.md) | 2026-11-27 的构建记录。费用和若干时长仍是待补，不要在别处另造数字。 |
| [`.cursor/skills/build-lecture-pack/SKILL.md`](../.cursor/skills/build-lecture-pack/SKILL.md) | 做课包。往播放器里加一讲，或把一讲做完。打开本仓库时，助手按这份做。说明见根目录 [`README.md`](../README.md#助手技能)。 |
| [`.cursor/skills/deploy-interactive-course/SKILL.md`](../.cursor/skills/deploy-interactive-course/SKILL.md) | 部署。把本地预览和/或线上 `/course` 更新到指定提交。只给已经能用提交者那台 Windows 电脑、也能连上课程服务器的人。里面没有密码，也没有密钥。 |

## 历史

保留，不删。读的时候先看每篇开头的说明。

| 文件 | 当时写了什么 |
| --- | --- |
| [`../详细设计.md`](../详细设计.md) | 设计全文。2026-11-28 的 §14 作废了「新标签打开步步解」。更早的章节还写着旧流程，以及胶片条后置。 |
| [`speyer-1a-exercise.md`](speyer-1a-exercise.md) | 曾准备交给外部题库的题面。播放器现在用 `data/checkpoints/`。 |
| [`superpowers/plans/2026-11-27-interactive-course-monday.md`](superpowers/plans/2026-11-27-interactive-course-monday.md) | 周一实现计划。写的时候还没有 Lecture 10，练习也还是外链。 |
| [`superpowers/specs/2026-11-27-lecture-layers-notes-design.md`](superpowers/specs/2026-11-27-lecture-layers-notes-design.md) | 胶片条、笔记、导览、放大镜的设计。这些功能已经在播放器里；长课胶片条后来收成当前页附近 12 帧。 |
