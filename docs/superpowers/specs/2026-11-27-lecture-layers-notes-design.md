# Lecture layers + Markdown notes — design note

> Shipped design, kept as written. The filmstrip, notes, guided tour, lens, and recap are in the player. A later change windows long decks to 12 frames around the current page; Speyer's 11 pages still all show.

Status: approved by 夏郡 on 2026-11-27 ("就这样"). This note records the accepted scope and the decisions made while building on the existing B player.

## Intent

Make the Monday demo feel like one designed place rather than a feature checklist, without inventing course content or breaking the one-screen rule.

## Layers

1. **The lecture object (base)**
   - Opening: the active cover is cloned into a viewport-fixed sheet, then flies to the player board once the player has mounted. Fallback: 180 ms fade. Reduced motion: fade only.
   - Filmstrip: 11 real slide frames above the transport. Click a frame to seek to that page's first cue; chapter boundaries are marked. The existing time ruler stays underneath for precise time seeking.
   - `Try it`: the explorable panel expands from the card's rectangle (FLIP via Web Animations), and collapses back before restoring the playhead.
2. **Lens (optional tool)**
   - `More → Lens` turns the board into a magnifier surface. A pointer lens shows a 2× crop of the same slide; tap pins it on touch; `Esc` closes.
   - It is a tool, not a second player. No fake zoom when no pointer is over the board.
3. **Director layer (optional)**
   - `More → Guided tour`: six presenter-paced stops (one clock, transcript, try it, checkpoint, notes, recap). Each stop seeks/opens real UI; no autoplay and no generated narration.
   - `More → Recap`: every real chapter as a row with its real start time; clicking a row seeks there. No generated claims.
4. **Notes**
   - A side panel next to Chapters/Transcript/Tutor, titled Notes.
   - One Markdown document per lecture in `localStorage` under `ic:v1:notes:<lectureId>`.
   - Edit/Preview; safe subset renderer (headings, bold, italic, lists, quotes, code, links); `Pin 2:58` inserts `[2:58](#t=178)`; clicking a time chip seeks; `Export .md`.
   - No server, no account, no upload.

## Information architecture

Player top bar: `Chapters · Transcript · Tutor · Notes · More`.

`More` contains: `Lecture video`, `Info`, `Lens`, `Guided tour`, `Recap`.

This keeps four persistent reading tools plus one menu at every width, including 390 px.

## One-screen rules

- Notes, tutor, chapters, transcript, info and recap share the existing 400 px side panel; mobile is full-screen inside the viewport.
- The filmstrip adds ~54 px above the transport; the board flex area absorbs it.
- The tour card floats above the panel and below the explorable overlay; it is skippable.
- The lens is inside the board; it never changes layout.
- No page-level scroll at 1440×900 or 390×844.

## Data / content

- No new course claims. Recap rows come from `meta.chapters`; tour copy is UI copy, not lecture content.
- Notes are user data only; no course pack changes.
- Existing Tutor/checkpoint features remain untouched.

## Verification

- Unit: markdown renderer safety/time links, notes persistence, filmstrip seek and chapter marks, recap rows, tour steps, More menu.
- E2E: notes type/save/preview/time seek, filmstrip navigation, tour smoke.
- Design check: one-screen metrics and app inspector; build; all existing 67 tests must keep passing.
