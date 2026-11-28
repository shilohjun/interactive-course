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
  const slides = Array.from({ length: meta.slides.count }, (_, index) => index + 1);
  const chapterSlides = new Set(chapters.map((chapter) => chapter.slide).filter((n) => n > 1));

  const goToSlide = (target: number) => {
    const at = firstTimeOfSlide(cues, target);
    if (at !== null) onSeek(at);
  };

  return (
    <nav className="filmstrip" aria-label="Slide filmstrip">
      <div className="filmstrip__meta">
        <span>
          {meta.slides.count} frames · {chapters.length} chapters
        </span>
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
