import { useState } from "react";
import type { Checkpoint } from "../types";

type CheckpointCardProps = {
  checkpoint: Checkpoint;
  onAsk: (question: string) => void;
  onDismiss: () => void;
};

type Status = "open" | "wrong" | "solved";

export function CheckpointCard({ checkpoint, onAsk, onDismiss }: CheckpointCardProps) {
  const [status, setStatus] = useState<Status>("open");
  const [picked, setPicked] = useState<number | null>(null);

  const choose = (index: number) => {
    if (status === "solved") return;
    const option = checkpoint.options[index];
    setPicked(index);
    setStatus(option?.correct ? "solved" : "wrong");
  };

  const hint =
    status === "wrong" && picked !== null
      ? checkpoint.options[picked]?.hint ?? "Not quite. Say why you picked that one."
      : null;

  return (
    <aside className="ask ask--check" aria-label="Checkpoint question">
      <p className="ask__kicker">Check · after slide {checkpoint.after_slide}</p>
      <p className="ask__body ask__body--prompt">{checkpoint.prompt}</p>

      <ul className="ask__options">
        {checkpoint.options.map((option, index) => {
          const isPicked = picked === index;
          const className = [
            "ask__option",
            isPicked && status === "solved" ? "ask__option--right" : "",
            isPicked && status === "wrong" ? "ask__option--wrong" : "",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <li key={option.text}>
              <button
                type="button"
                className={className}
                aria-pressed={isPicked}
                disabled={status === "solved"}
                onClick={() => choose(index)}
              >
                {option.text}
              </button>
            </li>
          );
        })}
      </ul>

      {hint ? (
        <p className="ask__hint" role="status">
          {hint}
        </p>
      ) : null}

      {status === "solved" ? (
        <p className="ask__explain" role="status">
          {checkpoint.explain}
        </p>
      ) : null}

      {checkpoint.ask ? (
        <button
          type="button"
          className="ask__link ask__link--button"
          onClick={() => onAsk(checkpoint.ask ?? checkpoint.prompt)}
        >
          {status === "solved" ? "Ask the tutor why" : "Stuck? Ask the tutor"}
        </button>
      ) : null}

      <button
        type="button"
        className="ask__dismiss"
        onClick={onDismiss}
        aria-label="Dismiss question"
        title="Dismiss"
      >
        ×
      </button>
    </aside>
  );
}
