import type { Chapter, Cue, LectureMeta } from "../types";
import { firstTimeOfSlide } from "../lib/timeline";

type SlideStripProps = {
  meta: LectureMeta;
  baseUrl: string;
  slide: number;
  cues: Cue[];
  chapters: Chapter[];
  onSeek: (time: number) => void;
};

export function SlideStrip({ meta, baseUrl, slide, cues, chapters, onSeek }: SlideStripProps) {
  const count = Math.max(0, meta.slides.count);
  // A 134-page deck must not mount 134 thumbnails. Keep a small window around
  // the current page; the window follows the clock as the lecture advances.
  const windowSize = Math.min(12, count);
  const windowStart =
    count <= windowSize
      ? 1
      : Math.min(Math.max(slide - Math.floor((windowSize - 1) / 2), 1), count - windowSize + 1);
  const slides = Array.from({ length: windowSize }, (_, index) => windowStart + index);
  const chapterSlides = new Set(chapters.map((chapter) => chapter.slide).filter((n) => n > 1));
  const baseLabel = `${count} frames${chapters.length ? ` · ${chapters.length} chapters` : ""}`;
  const windowLabel =
    windowSize === count ? baseLabel : `${baseLabel} · showing ${windowStart}–${windowStart + windowSize - 1}`;

  const goToSlide = (target: number) => {
    const at = firstTimeOfSlide(cues, target);
    if (at !== null) onSeek(at);
  };

  return (
    <nav className="filmstrip" aria-label="Slide filmstrip">
      <div className="filmstrip__meta">
        <span>{windowLabel}</span>
        <span className="filmstrip__hint">Click a frame to seek</span>
      </div>
      <div className="filmstrip__frames">
        {slides.map((number) => {
          const active = number === slide;
          return (
            <span className="filmstrip__slot" key={number}>
              {chapterSlides.has(number) ? (
                <span className="filmstrip__chapter" aria-hidden="true" />
              ) : null}
              <button
                type="button"
                className={`filmstrip__frame${active ? " is-active" : ""}`}
                aria-label={`Go to slide ${number}`}
                aria-current={active ? "true" : undefined}
                onClick={() => goToSlide(number)}
              >
                <img
                  src={`${baseUrl}course/lectures/${meta.id}/slides/${String(number).padStart(2, "0")}.webp`}
                  alt=""
                  draggable={false}
                />
                <span className="filmstrip__number" aria-hidden="true">
                  {String(number).padStart(2, "0")}
                </span>
              </button>
            </span>
          );
        })}
      </div>
    </nav>
  );
}
