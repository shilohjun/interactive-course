import { useEffect, useRef, useState } from "react";
import type { ExplorableRef } from "../types";
import { EXPLORABLES } from "../explorables/registry";

type RectLike = { left: number; top: number; width: number; height: number };

type ExplorableOverlayProps = {
  explorable: ExplorableRef;
  onClose: () => void;
  /** The Try it card's rectangle, so the panel can grow out of it. */
  origin?: RectLike | null;
};

const reducedMotion = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function ExplorableOverlay({ explorable, onClose, origin = null }: ExplorableOverlayProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);
  const [closing, setClosing] = useState(false);
  const Module = EXPLORABLES[explorable.module];

  useEffect(() => {
    closeRef.current?.focus();
    const panel = panelRef.current;
    if (!panel || !origin || reducedMotion() || typeof panel.animate !== "function") return;
    const target = panel.getBoundingClientRect();
    if (target.width <= 0 || target.height <= 0) return;
    const scaleX = origin.width / target.width;
    const scaleY = origin.height / target.height;
    panel.style.transformOrigin = "top left";
    panel.animate(
      [
        {
          transform: `translate(${origin.left - target.left}px, ${origin.top - target.top}px) scale(${scaleX}, ${scaleY})`,
          opacity: 0.35,
        },
        { transform: "none", opacity: 1 },
      ],
      { duration: 300, easing: "cubic-bezier(.2,.72,.2,1)" },
    );
  }, [origin]);

  const handleClose = () => {
    if (closingRef.current) return;
    const panel = panelRef.current;
    if (!origin || reducedMotion() || !panel || typeof panel.animate !== "function") {
      onClose();
      return;
    }
    const target = panel.getBoundingClientRect();
    if (target.width <= 0 || target.height <= 0) {
      onClose();
      return;
    }
    closingRef.current = true;
    setClosing(true);
    const animation = panel.animate(
      [
        { transform: "none", opacity: 1 },
        {
          transform: `translate(${origin.left - target.left}px, ${origin.top - target.top}px) scale(${origin.width / target.width}, ${origin.height / target.height})`,
          opacity: 0,
        },
      ],
      { duration: 220, easing: "cubic-bezier(.4,0,.6,1)" },
    );
    const finish = () => {
      if (finished) return;
      finished = true;
      onClose();
    };
    let finished = false;
    animation.addEventListener("finish", finish, { once: true });
    window.setTimeout(finish, 320);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div
      className={`overlay${closing ? " overlay--closing" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={`Explorable: ${explorable.label}`}
    >
      <div className="overlay__panel" ref={panelRef}>
        <header className="overlay__head">
          <div>
            <p className="overlay__kicker">Try it</p>
            <h2>{explorable.label}</h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="overlay__close"
            onClick={handleClose}
            aria-label="Close explorable"
          >
            Close
          </button>
        </header>
        <div className="overlay__body">
          {Module ? (
            <Module />
          ) : (
            <p className="overlay__missing">This explorable is not available yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
