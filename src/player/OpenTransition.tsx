import { useEffect, useRef, useState } from "react";
import {
  BOARD_READY_EVENT,
  OPEN_LECTURE_EVENT,
  type OpenTransitionDetail,
  type RectLike,
} from "../lib/openTransition";

const reducedMotion = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A viewport-fixed copy of the clicked cover. It starts where the cover was and
 * flies to the player's board once that board has actually mounted. If the
 * player takes too long, the copy fades instead of holding a blank sheet.
 */
export function OpenTransition() {
  const [start, setStart] = useState<OpenTransitionDetail | null>(null);
  const [target, setTarget] = useState<RectLike | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onStart = (event: Event) => {
      const detail = (event as CustomEvent<OpenTransitionDetail>).detail;
      if (!detail?.rect || !detail.image) return;
      setStart(detail);
      setTarget(null);
    };
    const onReady = (event: Event) => {
      const rect = (event as CustomEvent<RectLike>).detail;
      // The board can announce itself before this overlay's first sheet render;
      // keep the target so the flight effect can start as soon as both exist.
      if (rect) setTarget(rect);
    };
    window.addEventListener(OPEN_LECTURE_EVENT, onStart);
    window.addEventListener(BOARD_READY_EVENT, onReady);
    return () => {
      window.removeEventListener(OPEN_LECTURE_EVENT, onStart);
      window.removeEventListener(BOARD_READY_EVENT, onReady);
    };
  }, []);

  useEffect(() => {
    if (!start) return;
    const maxHold = window.setTimeout(() => {
      setStart(null);
      setTarget(null);
    }, 1400);
    return () => window.clearTimeout(maxHold);
  }, [start]);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!start || !target || !sheet) return;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      setStart(null);
      setTarget(null);
    };

    if (reducedMotion() || typeof sheet.animate !== "function") {
      window.setTimeout(finish, 160);
      return;
    }

    sheet.style.transformOrigin = "top left";
    const flight = sheet.animate(
      [
        {
          left: `${start.rect.left}px`,
          top: `${start.rect.top}px`,
          width: `${start.rect.width}px`,
          height: `${start.rect.height}px`,
          opacity: 1,
        },
        {
          left: `${target.left}px`,
          top: `${target.top}px`,
          width: `${target.width}px`,
          height: `${target.height}px`,
          opacity: 1,
        },
      ],
      { duration: 420, easing: "cubic-bezier(.2,.72,.2,1)", fill: "forwards" },
    );
    flight.addEventListener(
      "finish",
      () => {
        const fade = sheet.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 130,
          fill: "forwards",
        });
        fade.addEventListener("finish", finish, { once: true });
        window.setTimeout(finish, 220);
      },
      { once: true },
    );
    window.setTimeout(finish, 900);
    return () => {
      flight.cancel();
    };
  }, [start, target]);

  if (!start) return null;

  return (
    <div
      className="open-transition"
      ref={sheetRef}
      style={{
        left: start.rect.left,
        top: start.rect.top,
        width: start.rect.width,
        height: start.rect.height,
      }}
      aria-hidden="true"
    >
      <img src={start.image} alt="" />
    </div>
  );
}
