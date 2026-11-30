import type { ReactNode } from "react";
import type { Checkpoint } from "../types";

type QuestionsPanelProps = {
  checkpoints: Checkpoint[];
  live: ReactNode;
  onOpenSlide: (slide: number) => void;
  onClose: () => void;
};

export function QuestionsPanel({ checkpoints, live, onOpenSlide, onClose }: QuestionsPanelProps) {
  return (
    <section className="questions-panel" role="region" aria-label="Questions">
      <header className="panel-head">
        <p>Questions</p>
        <button type="button" className="panel-close" onClick={onClose} aria-label="Close questions">
          Close
        </button>
      </header>
      {live}
      {checkpoints.length === 0 ? (
        <p className="questions-panel__empty">This lecture has no checkpoint questions.</p>
      ) : (
        <ul className="questions-panel__list">
          {checkpoints.map((checkpoint) => (
            <li key={`${checkpoint.after_slide}:${checkpoint.prompt}`}>
              <button type="button" className="question-jump" onClick={() => onOpenSlide(checkpoint.after_slide)}>
                <span className="question-jump__slide">After slide {checkpoint.after_slide}</span>
                <span>{checkpoint.prompt}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
