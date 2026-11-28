import type { LectureMeta, Transcript } from "../types";
import {
  buildContextMessage,
  buildSystemPrompt,
  buildTutorMessages,
  describeFailure,
  looksLikeApiKey,
  nearbyCues,
  readSseDelta,
} from "./tutor";

const META: LectureMeta = {
  id: "lecture-10",
  title: "Multimodal LLMs",
  subtitle: "",
  courseId: "cuhksz-nlp",
  duration: 6435,
  slides: { count: 134, pdf: "slides.pdf" },
  media: { file: "lecture-10.mp4" },
  chapters: [
    { id: "clip", title: "CLIP and Flamingo", start: 445, slide: 11 },
    { id: "arch", title: "Architecture", start: 1619, slide: 36 },
  ],
  source: {
    instructor: "Benyou Wang",
    course: "NLP",
    institution: "CUHK-Shenzhen",
    courseUrl: "https://example.test",
    videoUrl: "https://example.test",
    licenseNote: "",
  },
};

const TRANSCRIPT: Transcript = {
  cues: [
    { start: 0, end: 10, slide: 1, text: "cue one" },
    { start: 10, end: 20, slide: 2, text: "cue two" },
    { start: 20, end: 30, slide: 3, text: "cue three" },
    { start: 30, end: 40, slide: 4, text: "cue four" },
    { start: 40, end: 50, slide: 5, text: "cue five" },
    { start: 50, end: 60, slide: 6, text: "cue six" },
    { start: 60, end: 70, slide: 7, text: "cue seven" },
    { start: 70, end: 80, slide: 8, text: "cue eight" },
    { start: 80, end: 90, slide: 9, text: "cue nine" },
    { start: 90, end: 100, slide: 10, text: "cue ten" },
  ],
  exercises: [],
  explorables: [],
  checkpoints: [
    { after_slide: 5, prompt: "Which objective aligns the two towers?", options: [], explain: "" },
    { after_slide: 9, prompt: "Far away checkpoint", options: [], explain: "" },
  ],
};

const context = {
  meta: META,
  transcript: TRANSCRIPT,
  time: 55,
  slide: 6,
  chapter: META.chapters[0],
};

describe("nearbyCues", () => {
  it("keeps a window around the playhead, not the whole lecture", () => {
    expect(nearbyCues(TRANSCRIPT.cues, 55).map((cue) => cue.text)).toEqual([
      "cue two",
      "cue three",
      "cue four",
      "cue five",
      "cue six",
      "cue seven",
      "cue eight",
      "cue nine",
      "cue ten",
    ]);
  });

  it("clamps at both ends", () => {
    expect(nearbyCues(TRANSCRIPT.cues, 0)[0].text).toBe("cue one");
    expect(nearbyCues(TRANSCRIPT.cues, 10_000).at(-1)?.text).toBe("cue ten");
  });

  it("survives an empty transcript", () => {
    expect(nearbyCues([], 12)).toEqual([]);
  });
});

describe("prompt assembly", () => {
  it("tells the tutor where the reader is and forbids giving the answer", () => {
    const system = buildSystemPrompt(context);
    expect(system).toContain("Multimodal LLMs");
    expect(system).toContain("slide 6 of 134");
    expect(system).toContain("CLIP and Flamingo");
    expect(system).toMatch(/Never hand over the final answer/i);
  });

  it("passes the nearby transcript as ground truth and skips distant checkpoints", () => {
    const message = buildContextMessage(context);
    expect(message).toContain("cue six");
    expect(message).not.toContain("cue one");
    expect(message).toContain("Which objective aligns the two towers?");
    expect(message).not.toContain("Far away checkpoint");
  });

  it("puts the conversation after the system turn", () => {
    const messages = buildTutorMessages(context, [
      { role: "user", content: "why contrastive?" },
      { role: "assistant", content: "What does the model compare?" },
    ]);
    expect(messages).toHaveLength(4);
    expect(messages[0].role).toBe("user");
    expect(messages[1].role).toBe("assistant");
    expect(messages[2]).toEqual({ role: "user", content: "why contrastive?" });
    expect(messages[3].content).toContain("What does the model compare?");
  });
});

describe("readSseDelta", () => {
  it("returns the incremental text", () => {
    expect(
      readSseDelta('data: {"choices":[{"delta":{"content":"Hel"}}]}'),
    ).toBe("Hel");
  });

  it("ignores keep-alives, role-only deltas and the sentinel", () => {
    expect(readSseDelta(": keep-alive")).toBeNull();
    expect(readSseDelta("data: [DONE]")).toBeNull();
    expect(readSseDelta('data: {"choices":[{"delta":{"role":"assistant"}}]}')).toBeNull();
    expect(readSseDelta("event: ping")).toBeNull();
  });

  it("does not throw on a truncated frame", () => {
    expect(readSseDelta('data: {"choices":[{"delta":{"content":')).toBeNull();
  });
});

describe("describeFailure", () => {
  it("separates a bad key from an empty balance", () => {
    expect(describeFailure(401, "").kind).toBe("auth");
    expect(describeFailure(402, "").kind).toBe("balance");
    expect(describeFailure(429, "").kind).toBe("rate");
    expect(describeFailure(503, "boom").kind).toBe("server");
  });
});

describe("looksLikeApiKey", () => {
  it("accepts the usual shape and rejects junk", () => {
    expect(looksLikeApiKey("sk-1234567890abcdef1234")).toBe(true);
    expect(looksLikeApiKey("  sk-1234567890abcdef1234  ")).toBe(true);
    expect(looksLikeApiKey("hello")).toBe(false);
    expect(looksLikeApiKey("sk-short")).toBe(false);
  });
});
