/**
 * Reserved cue field from the design notes. `ref` names a region in
 * `Transcript.highlights`; it does not carry geometry itself.
 */
export type CueHighlight = {
  slide: number;
  ref: string;
};

/**
 * A named area of a slide. `x`, `y`, `w`, and `h` are fractions of the slide
 * image, origin at the top-left, each edge inside the page.
 */
export type HighlightRegion = {
  ref: string;
  slide: number;
  x: number;
  y: number;
  w: number;
  h: number;
};

export type Cue = {
  start: number;
  end: number;
  slide: number;
  text: string;
  text_zh?: string;
  chapter?: string;
  highlight?: CueHighlight;
};

export type Chapter = {
  id: string;
  title: string;
  start: number;
  slide: number;
};

export type Exercise = {
  after_slide: number;
  label: string;
  problem: string;
  url: string;
};

export type CheckpointOption = {
  text: string;
  correct?: boolean;
  /** Shown when this particular wrong option is picked; never the answer itself. */
  hint?: string;
};

/** A short multiple-choice check that sits on the board at a key moment. */
export type Checkpoint = {
  after_slide: number;
  prompt: string;
  options: CheckpointOption[];
  /** One line shown once the right option is picked. */
  explain: string;
  /** Optional question handed to the tutor when the reader asks to go deeper. */
  ask?: string;
};

export type ExplorableRef = {
  id: string;
  at: number;
  slide: number;
  label: string;
  module: string;
};

export type LectureSource = {
  instructor: string;
  course: string;
  institution: string;
  courseUrl: string;
  videoUrl: string;
  licenseNote: string;
};

export type LectureMeta = {
  id: string;
  title: string;
  subtitle: string;
  courseId: string;
  duration: number;
  slides: { count: number; pdf: string };
  media: { file: string };
  chapters: Chapter[];
  source: LectureSource;
};

export type Transcript = {
  cues: Cue[];
  exercises: Exercise[];
  explorables: ExplorableRef[];
  checkpoints?: Checkpoint[];
  /** Optional region catalog. Lectures without it stay page-level only. */
  highlights?: HighlightRegion[];
};

export type ShelfCover = {
  src?: string;
  kicker?: string;
  big?: string;
  small?: string;
};

export type ShelfCard = {
  id: string;
  code: string;
  course: string;
  title: string;
  institution: string;
  instructor: string;
  status: "live" | "soon";
  href?: string;
  cover: ShelfCover;
  meta?: string;
  sourceNote?: string;
  sourceUrl?: string;
  videoUrl?: string;
  licenseNote?: string;
};

export type CourseIndex = {
  site: {
    title: string;
    tagline: string;
    attribution: string;
    playerNote: string;
  };
  shelf: ShelfCard[];
};
