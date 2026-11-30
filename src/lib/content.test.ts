import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isDrawableRegion } from "./highlight";
import type { LectureMeta, Transcript } from "../types";

const root = process.cwd();

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(join(root, path), "utf8")) as T;
}

const meta = readJson<LectureMeta>("public/course/lectures/speyer-1a/meta.json");
const transcript = readJson<Transcript>("public/course/lectures/speyer-1a/transcript.json");

const lecture10 = readJson<LectureMeta>("public/course/lectures/lecture-10/meta.json");
const lecture10Transcript = readJson<Transcript>(
  "public/course/lectures/lecture-10/transcript.json",
);

/** Shared rules for the multiple-choice checks, applied to every pack. */
function expectValidCheckpoints(
  label: string,
  deck: LectureMeta,
  pack: Transcript,
): void {
  const checks = pack.checkpoints ?? [];
  expect(checks.length).toBeGreaterThan(0);
  const slides = checks.map((check) => check.after_slide);
  expect(new Set(slides).size).toBe(slides.length);

  for (const check of checks) {
    expect(check.after_slide).toBeGreaterThanOrEqual(1);
    expect(check.after_slide).toBeLessThanOrEqual(deck.slides.count);
    expect(check.prompt.length).toBeGreaterThan(10);
    expect(check.explain.length).toBeGreaterThan(10);

    const correct = check.options.filter((option) => option.correct);
    expect(correct, `${label} slide ${check.after_slide}: one right answer`).toHaveLength(1);
    expect(check.options.length).toBeGreaterThanOrEqual(3);

    for (const option of check.options) {
      expect(option.text.length).toBeGreaterThan(0);
      // A wrong option must say why it is wrong, and must not smuggle the answer in.
      if (!option.correct) expect(option.hint).toBeTruthy();
    }
  }
}

/** Region boxes are optional. When a pack has them, every cue ref must resolve. */
function expectValidHighlights(label: string, deck: LectureMeta, pack: Transcript): void {
  const regions = pack.highlights ?? [];
  const seen = new Set<string>();
  for (const region of regions) {
    expect(isDrawableRegion(region), `${label} ${region.ref}`).toBe(true);
    expect(region.slide).toBeLessThanOrEqual(deck.slides.count);
    const key = `${region.slide}:${region.ref}`;
    expect(seen.has(key), `${label} duplicate ${key}`).toBe(false);
    seen.add(key);
  }
  for (const cue of pack.cues) {
    if (!cue.highlight) continue;
    expect(cue.highlight.slide).toBe(cue.slide);
    expect(seen.has(`${cue.highlight.slide}:${cue.highlight.ref}`)).toBe(true);
  }
}

describe("Speyer 1a course pack", () => {
  it("has an ordered chapter list inside the deck", () => {
    expect(meta.chapters).toHaveLength(6);
    for (let index = 1; index < meta.chapters.length; index += 1) {
      expect(meta.chapters[index].start).toBeGreaterThan(meta.chapters[index - 1].start);
    }
    for (const chapter of meta.chapters) {
      expect(chapter.slide).toBeGreaterThanOrEqual(1);
      expect(chapter.slide).toBeLessThanOrEqual(meta.slides.count);
    }
  });

  it("has sorted cues with positive duration and valid slides", () => {
    expect(transcript.cues.length).toBeGreaterThan(50);
    const chapterIds = new Set(meta.chapters.map((chapter) => chapter.id));
    for (let index = 0; index < transcript.cues.length; index += 1) {
      const cue = transcript.cues[index];
      expect(cue.start).toBeLessThan(cue.end);
      expect(cue.slide).toBeGreaterThanOrEqual(1);
      expect(cue.slide).toBeLessThanOrEqual(meta.slides.count);
      expect(cue.text.length).toBeGreaterThan(0);
      if (cue.chapter) expect(chapterIds.has(cue.chapter)).toBe(true);
      if (index > 0) expect(cue.start).toBeGreaterThanOrEqual(transcript.cues[index - 1].start);
    }
    expect(transcript.cues[transcript.cues.length - 1].end).toBeGreaterThan(830);
  });

  it("keeps exactly one explorable and no outbound exercise links", () => {
    expect(transcript.explorables).toHaveLength(1);
    expect(transcript.explorables[0].module).toBe("approx-linear");
    expect(transcript.explorables[0].slide).toBe(6);
    // Practice happens inside the player now: no jumping to an external tutor.
    expect(transcript.exercises).toHaveLength(0);
    for (const pack of [transcript, lecture10Transcript]) {
      for (const exercise of pack.exercises) {
        expect(exercise.url).toBe("");
      }
    }
  });

  it("keeps page-level cues until a real region catalog exists", () => {
    expectValidHighlights("speyer-1a", meta, transcript);
    expect(transcript.highlights ?? []).toHaveLength(0);
    expect(transcript.cues.some((cue) => cue.highlight)).toBe(false);
  });

  it("ships well-formed checkpoints that do not collide with the explorable", () => {
    expectValidCheckpoints("speyer-1a", meta, transcript);
    const explorableSlide = transcript.explorables[0].slide;
    for (const check of transcript.checkpoints ?? []) {
      // The check card and the "try it" chip both sit bottom-left on the board.
      expect(check.after_slide).not.toBe(explorableSlide);
    }
  });
});

describe("Lecture 10 course pack", () => {
  it("keeps every chapter inside the 134-page deck", () => {
    expect(lecture10.slides.count).toBe(134);
    expect(lecture10.chapters).toHaveLength(9);
    for (let index = 1; index < lecture10.chapters.length; index += 1) {
      expect(lecture10.chapters[index].start).toBeGreaterThan(
        lecture10.chapters[index - 1].start,
      );
    }
    for (const chapter of lecture10.chapters) {
      expect(chapter.slide).toBeGreaterThanOrEqual(1);
      expect(chapter.slide).toBeLessThanOrEqual(lecture10.slides.count);
    }
  });

  it("has sorted cues that stay inside the lecture", () => {
    const { cues } = lecture10Transcript;
    expect(cues.length).toBeGreaterThan(500);
    const chapterIds = new Set(lecture10.chapters.map((chapter) => chapter.id));
    for (let index = 0; index < cues.length; index += 1) {
      const cue = cues[index];
      expect(cue.start).toBeLessThan(cue.end);
      expect(cue.slide).toBeGreaterThanOrEqual(1);
      expect(cue.slide).toBeLessThanOrEqual(lecture10.slides.count);
      expect(cue.text.length).toBeGreaterThan(0);
      if (cue.chapter) expect(chapterIds.has(cue.chapter)).toBe(true);
      if (index > 0) expect(cue.start).toBeGreaterThanOrEqual(cues[index - 1].start);
    }
    expect(cues[cues.length - 1].end).toBeLessThanOrEqual(lecture10.duration);
    expect(cues[cues.length - 1].end).toBeGreaterThan(lecture10.duration - 10);
  });

  it("carries the official bilingual transcript", () => {
    const { cues } = lecture10Transcript;
    const withChinese = cues.filter((cue) => cue.text_zh && cue.text_zh.length > 0);
    expect(withChinese).toHaveLength(cues.length);
    // Chinese lines are Chinese, not a copy of the English.
    expect(withChinese[0].text_zh).not.toBe(withChinese[0].text);
    expect(withChinese[0].text_zh).toMatch(/[\u4e00-\u9fff]/);
  });

  it("ships well-formed checkpoints", () => {
    expectValidCheckpoints("lecture-10", lecture10, lecture10Transcript);
  });

  it("keeps page-level cues until a real region catalog exists", () => {
    expectValidHighlights("lecture-10", lecture10, lecture10Transcript);
    expect(lecture10Transcript.highlights ?? []).toHaveLength(0);
    expect(lecture10Transcript.cues.some((cue) => cue.highlight)).toBe(false);
  });

  it("ships one slide image per page and a deck to download", () => {
    const dir = join(root, "public/course/lectures/lecture-10");
    const images = readdirSync(join(dir, "slides")).filter((name) => name.endsWith(".webp"));
    expect(images).toHaveLength(lecture10.slides.count);
    expect(existsSync(join(dir, lecture10.slides.pdf))).toBe(true);
    expect(existsSync(join(dir, "transcript.json"))).toBe(true);
  });
});
