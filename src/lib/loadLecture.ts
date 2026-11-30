import type { LectureMeta, Transcript } from "../types";

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load ${url} (HTTP ${response.status})`);
  }
  return (await response.json()) as T;
}

export type LectureData = {
  meta: LectureMeta;
  transcript: Transcript;
};

export async function loadLecture(id: string): Promise<LectureData> {
  const base = `${import.meta.env.BASE_URL}course/lectures/${id}/`;
  const [meta, rawTranscript] = await Promise.all([
    fetchJson<LectureMeta>(`${base}meta.json`),
    fetchJson<Transcript>(`${base}transcript.json`),
  ]);

  if (!meta || !Array.isArray(meta.chapters)) {
    throw new Error(`Lecture ${id} is missing its chapter list`);
  }
  if (!rawTranscript || !Array.isArray(rawTranscript.cues)) {
    throw new Error(`Lecture ${id} is missing its transcript`);
  }

  // A pack may omit the optional lists entirely; normalise once here so the
  // player never has to guard each lookup.
  const transcript: Transcript = {
    cues: rawTranscript.cues,
    exercises: rawTranscript.exercises ?? [],
    explorables: rawTranscript.explorables ?? [],
    checkpoints: rawTranscript.checkpoints ?? [],
    highlights: Array.isArray(rawTranscript.highlights) ? rawTranscript.highlights : [],
  };

  return { meta, transcript };
}
