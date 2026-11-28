import type { Chapter, Cue, LectureMeta, Transcript } from "../types";

/** Where the browser keeps the reader's own DeepSeek key. Never bundled, never shipped. */
export const API_KEY_STORAGE = "deepseek-api-key";
export const TUTOR_ENDPOINT = "https://api.deepseek.com/chat/completions";
export const TUTOR_MODEL = "deepseek-chat";
/** Cues on either side of the playhead that go into the prompt. */
const CONTEXT_WINDOW = 4;

export type TutorRole = "user" | "assistant";
export type TutorMessage = { role: TutorRole; content: string };

export function readApiKey(): string {
  try {
    return (window.localStorage.getItem(API_KEY_STORAGE) ?? "").trim();
  } catch {
    return "";
  }
}

export function saveApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) window.localStorage.setItem(API_KEY_STORAGE, trimmed);
    else window.localStorage.removeItem(API_KEY_STORAGE);
  } catch {
    // Private mode or a full quota: the panel keeps working for this session only.
  }
}

/** Rough check so an obvious typo does not cost a round trip. */
export function looksLikeApiKey(key: string): boolean {
  return /^sk-[A-Za-z0-9_-]{16,}$/.test(key.trim());
}

export type TutorContext = {
  meta: LectureMeta;
  transcript: Transcript;
  /** Playhead in seconds. */
  time: number;
  slide: number;
  chapter: Chapter | null;
};

/** The lines the tutor is allowed to "see": a window around the playhead. */
export function nearbyCues(cues: Cue[], time: number): Cue[] {
  if (cues.length === 0) return [];
  let index = 0;
  for (let i = 0; i < cues.length; i += 1) {
    if (cues[i].start <= time) index = i;
    else break;
  }
  const from = Math.max(0, index - CONTEXT_WINDOW);
  const to = Math.min(cues.length - 1, index + CONTEXT_WINDOW);
  return cues.slice(from, to + 1);
}

export function buildSystemPrompt(context: TutorContext): string {
  const { meta, chapter, slide } = context;
  const total = meta.slides.count;
  const where = chapter ? `Chapter "${chapter.title}"` : "The opening of the lecture";
  return [
    `You are a Socratic tutor inside an interactive lecture player. The student is watching "${meta.title}" (${meta.source.course}, ${meta.source.institution}) by ${meta.source.instructor}.`,
    `They are on slide ${slide} of ${total}. ${where}.`,
    "",
    "How you answer:",
    "- Never hand over the final answer. Ask one question that moves them one step closer.",
    "- Keep every reply under 90 words: one short paragraph, then one question.",
    "- Use the transcript lines you are given as the ground truth about what was just said. If something was not covered, say so instead of inventing it.",
    "- If the student is wrong, name the specific confusion and ask a question that exposes it; do not just say \"try again\".",
    "- If the student explicitly asks for the answer twice, give the key idea in one sentence, then ask them to finish the step themselves.",
    "- Reply in the language the student writes in.",
  ].join("\n");
}

export function buildContextMessage(context: TutorContext): string {
  const cues = nearbyCues(context.transcript.cues, context.time);
  const lines = cues.map((cue) => `[${cue.slide}] ${cue.text}`);
  const checkpoints = (context.transcript.checkpoints ?? [])
    .filter((checkpoint) => Math.abs(checkpoint.after_slide - context.slide) <= 1)
    .map((checkpoint) => `- ${checkpoint.prompt}`);
  return [
    "What the student is looking at right now:",
    `Slide ${context.slide}. Transcript just before and after the playhead:`,
    lines.length > 0 ? lines.join("\n") : "(no transcript at this point)",
    checkpoints.length > 0 ? `\nChecks already offered on this slide:\n${checkpoints.join("\n")}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** System prompt + live context + the conversation so far. */
export function buildTutorMessages(
  context: TutorContext,
  conversation: TutorMessage[],
): TutorMessage[] {
  return [
    { role: "user", content: `${buildSystemPrompt(context)}\n\n${buildContextMessage(context)}` },
    { role: "assistant", content: "Understood. I will keep the student doing the thinking." },
    ...conversation,
  ];
}

/**
 * Pull the incremental text out of one SSE `data:` line.
 * Returns null for keep-alives, role-only deltas, and the `[DONE]` sentinel.
 */
export function readSseDelta(line: string): string | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith("data:")) return null;
  const payload = trimmed.slice(5).trim();
  if (!payload || payload === "[DONE]") return null;
  try {
    const parsed = JSON.parse(payload) as {
      choices?: { delta?: { content?: string | null } }[];
    };
    return parsed.choices?.[0]?.delta?.content ?? null;
  } catch {
    return null;
  }
}

/** Errors worth telling the reader apart, so the panel can give advice. */
export type TutorErrorKind = "auth" | "balance" | "rate" | "network" | "server";

export type TutorError = { kind: TutorErrorKind; detail: string };

export function describeFailure(status: number, body: string): TutorError {
  if (status === 401 || status === 403) {
    return { kind: "auth", detail: "The key was rejected. Check it and save it again." };
  }
  if (status === 402) {
    return { kind: "balance", detail: "The DeepSeek account behind this key has no balance." };
  }
  if (status === 429) {
    return { kind: "rate", detail: "Too many requests. Wait a moment and ask again." };
  }
  if (status >= 500) {
    return { kind: "server", detail: `DeepSeek returned ${status}. Try again shortly.` };
  }
  return { kind: "server", detail: body.slice(0, 200) || `Request failed with ${status}.` };
}
