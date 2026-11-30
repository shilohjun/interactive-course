---
name: Build lecture pack
description: >-
  Use when adding or completing a lecture in the interactive course player:
  build a course pack with a shelf entry, timed transcript, slides, video, and
  optional checkpoints, explorables, or region highlights.
---
# Build a lecture pack

The player is pack-driven. A new lecture is a new pack, not a new UI. Follow this recipe whenever you add a lecture, finish a `soon` shelf item, or rebuild a pack from source materials.

## 1. Check sources first

Do not invent a complete pack. You need at least: permission or a clear license to use the lecture, a video (or official narrated recording), and slides. Record attribution: instructor, course, institution, source URL, video URL, and a license note.

Chinese captions: use an official transcript when one exists. If there is no official Chinese source, leave `text_zh` empty or, only if asked, machine-translate and label the result as unproofread. Never present machine translation as official bilingual captions.

Do not commit videos, `.env` files, API keys, or private handoff notes.

## 2. Pack layout

Each lecture lives at `public/course/lectures/<id>/`:

- `meta.json` — id, title, subtitle, courseId, duration (seconds), `slides.count`, `slides.pdf`, `media.file` (basename only), chapters, `source`
- `transcript.json` — `cues`, plus `exercises` (usually `[]`), `explorables`, `checkpoints`, optional `highlights`
- `slides/01.webp`, `02.webp`, … zero-padded, one image per page, matching `slides.count`
- `slides.pdf`, `poster.jpg` if you have them, and a short `SOURCES.txt` if useful

The video file is `public/media/<media.file>`. It is gitignored. Add a fetch-and-hash step to `scripts/fetch-media.sh` (or the project’s equivalent) so others can obtain the same file. The player clock is the video’s `currentTime`; cues, slides, and chapters must be aligned to that clock.

Shelf entry goes in `public/course/course.json`:

- `id` matches the lecture folder and `meta.id`
- `status` is `live` only when the pack can actually be opened (video + slides + cues). Use `soon` if the cover exists but the pack is incomplete; a `soon` item has a cover and no `href` until it is ready
- `cover.src`, `meta` line (duration, slide count, chapters), `sourceNote`, `sourceUrl`, `videoUrl`, `licenseNote`
- Keep the site-level `attribution` in sync when you add a new instructor or course

## 3. Choose an authoring path

### Path A — official timed transcript exists

When the lecture already publishes timed sentences with slide indices (and official bilingual text, if any), compile that source into `transcript.json` and `meta.json`. Do not re-transcribe or re-translate over official cues. The Lecture 10 builder (`scripts/build_lecture10_pack.py`) is a reference for this path; do not run it unchanged on a different lecture.

### Path B — raw video and a slide PDF

Use the existing scripts, then review by hand:

1. Place or fetch the video into `public/media/<id>.mp4` and record its SHA-256.
2. Render slides: `python scripts/slides_to_webp.py <slides.pdf> public/course/lectures/<id>/slides --width 1440`. Copy the PDF into the lecture folder.
3. Extract mono 16-bit PCM wav (ffmpeg) and transcribe: `python scripts/transcribe.py .cache/<id>.wav .cache/<id>-asr.json`. Default model is English `medium.en`; change the language and model if the lecture is not English.
4. Detect slide changes only after you remeasure the crop. `scripts/detect_slides.py` defaults to a Speyer-specific crop `(185, 95, 945, 640)` inside a `1152x720` frame. A different recording layout will mis-detect flips. Sample frames, inspect peaks (`scripts/inspect_frames.py`), and build a reviewed `data/<id>.timeline.json` with `slideStarts` (seconds, one per slide, starting at 0).
5. Build cues: `python scripts/build_cues.py .cache/<id>-asr.json data/<id>.timeline.json public/course/lectures/<id>/transcript.json`. Proofread the cues. Timeline `fixes` can correct ASR wording before or after this step; awkward sentence splits still need a human pass.
6. Write `meta.json`. Set `duration` from the video. Add `chapters` with `id`, `title`, `start`, and `slide`, in time order, each start matching a real cue/slide boundary.

## 4. Optional layers (add after the core pack plays)

**Checkpoints (in-player questions).** Author them in `data/checkpoints/<id>.json`, not by hand-editing the transcript. Each item needs `after_slide`, `prompt`, at least two `options` with exactly one `correct: true`, a `hint` on every wrong option, `explain`, and `ask`. Then run `python scripts/apply_checkpoints.py <id>`. Re-run this after any script that rewrites `transcript.json`. Do not place a checkpoint on the same slide as an explorable.

**Explorables.** A cue-time widget, e.g. `{ "id", "at", "slide", "label", "module" }`. Only add one when the module actually exists in the player.

**Region highlights ("说到哪，框到哪").** Optional. Geometry does not live on the cue. A cue may carry `highlight: { "slide", "ref" }`. Boxes go in `transcript.highlights`: `{ "ref", "slide", "x", "y", "w", "h" }` as fractions of the slide image, origin top-left, box fully inside the page. The box appears only while that cue is the playing sentence (`playingCue`), not merely the upcoming caption. If a ref is missing, off-page, or invalid, the player draws nothing and stays page-level. Do not fill fake regions just to look finished; skip this layer until you can mark real spoken targets.

**Chinese captions.** Official `text_zh` on each cue when you have an official source. `scripts/translate_cues.py` is a last-resort helper and requires a DeepSeek key in the environment, not in the repo. If you use it, keep the output clearly labeled unproofread.

## 5. Validate before calling it live

- Every cue `slide` is in `1..slides.count`, `end > start`, and times stay inside the video duration.
- Chapter starts are non-decreasing and point at real slides.
- There is one `slides/NN.webp` per page.
- If `highlights` exist, every cue `highlight.ref` resolves on the same slide and each box is drawable.
- Checkpoints pass `apply_checkpoints.py` validation and do not collide with explorables.
- `npm test` still passes (pack tests fail if you leave unofficial highlight or caption leftovers in a lecture that should stay page-level-only).
- Play the lecture locally (`npm run dev`, open `/course/#/lecture/<id>`) and spot-check: first sentence, a mid-lecture slide flip, one checkpoint, and any highlight or explorable you added.
- Only then set the shelf `status` to `live` and add `href`.

## 6. Done when

The lecture opens from the shelf, the video drives slides and captions, attribution is visible, media is fetchable by hash and not committed, and any optional layer you added is real source-backed data rather than placeholders.
