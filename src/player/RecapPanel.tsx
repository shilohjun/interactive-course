import type { Chapter } from "../types";
import { formatTime } from "../lib/timeline";

type RecapPanelProps = {
  chapters: Chapter[];
  current: Chapter | null;
  onSeek: (time: number) => void;
  onClose: () => void;
};

export function RecapPanel({ chapters, current, onSeek, onClose }: RecapPanelProps) {
  return (
    <section className="recap" aria-label="Lecture recap">
      <header className="panel-head">
        <p>Recap</p>
        <button type="button" className="panel-close" onClick={onClose} aria-label="Close recap">
          Close
        </button>
      </header>

      <div className="recap__intro">
        <p className="recap__kicker">One screen</p>
        <h2>{chapters.length} chapters, one clock.</h2>
        <p>Every row jumps back to its real second. No new claims, just the lecture.</p>
      </div>

      <ol className="recap__list">
        {chapters.map((chapter, index) => (
          <li key={chapter.id}>
            <button
              type="button"
              className="recap__row"
              aria-current={current?.id === chapter.id ? "true" : undefined}
              onClick={() => onSeek(chapter.start)}
            >
              <span className="recap__number">{String(index + 1).padStart(2, "0")}</span>
              <span className="recap__title">{chapter.title}</span>
              <span className="recap__time">{formatTime(chapter.start)}</span>
            </button>
          </li>
        ))}
      </ol>

      <p className="recap__foot">A recap is a way back in, not a replacement for the lecture.</p>
    </section>
  );
}
