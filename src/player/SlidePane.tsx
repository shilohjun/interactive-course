import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

type Box = { x: number; y: number; width: number; height: number };

const STORAGE_KEY = "ic:v1:slide-pane";
const MIN_WIDTH = 220;
const MIN_HEIGHT = 150;
const DEFAULT_BOX: Box = { x: 16, y: 16, width: 320, height: 220 };

function readBox(): Box | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Box>;
    if (
      typeof parsed.x !== "number" ||
      typeof parsed.y !== "number" ||
      typeof parsed.width !== "number" ||
      typeof parsed.height !== "number"
    ) {
      return null;
    }
    return { x: parsed.x, y: parsed.y, width: parsed.width, height: parsed.height };
  } catch {
    return null;
  }
}

type SlidePaneProps = {
  /** Video-main layout: the slides sit in a small draggable window. */
  floating: boolean;
  children: ReactNode;
};

/**
 * The slide surface. In slides and side-by-side layouts it fills its cell.
 * In the video layout it becomes the small pane, without remounting the board.
 */
export function SlidePane({ floating, children }: SlidePaneProps) {
  const ref = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    mode: "move" | "resize";
    startX: number;
    startY: number;
    origin: Box;
  } | null>(null);
  const [box, setBox] = useState<Box | null>(() => readBox());

  // First open sits at the bottom of the stage, clear of the video picture.
  useEffect(() => {
    if (!floating || box) return;
    const parent = ref.current?.offsetParent;
    if (!(parent instanceof HTMLElement) || parent.clientHeight < MIN_HEIGHT) return;
    const width = DEFAULT_BOX.width;
    const height = DEFAULT_BOX.height;
    setBox({
      x: 12,
      y: Math.max(12, parent.clientHeight - height - 12),
      width,
      height,
    });
  }, [floating, box]);

  useEffect(() => {
    if (!floating || !box) return;
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(box));
      } catch {
        // The pane still sits where the reader left it this visit.
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [box, floating]);

  const shown = box ?? DEFAULT_BOX;

  const begin = (mode: "move" | "resize") => (event: ReactPointerEvent<HTMLElement>) => {
    if (!floating) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      mode,
      startX: event.clientX,
      startY: event.clientY,
      origin: shown,
    };
  };

  const move = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    const parent = ref.current?.offsetParent;
    if (!drag || !(parent instanceof HTMLElement)) return;
    const bounds = parent.getBoundingClientRect();
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (drag.mode === "move") {
      const width = drag.origin.width;
      const height = drag.origin.height;
      setBox({
        width,
        height,
        x: Math.min(Math.max(0, drag.origin.x + dx), Math.max(0, bounds.width - width)),
        y: Math.min(Math.max(0, drag.origin.y + dy), Math.max(0, bounds.height - height)),
      });
      return;
    }
    const width = Math.min(
      Math.max(MIN_WIDTH, drag.origin.width + dx),
      Math.max(MIN_WIDTH, bounds.width - drag.origin.x),
    );
    const height = Math.min(
      Math.max(MIN_HEIGHT, drag.origin.height + dy),
      Math.max(MIN_HEIGHT, bounds.height - drag.origin.y),
    );
    setBox({ ...drag.origin, width, height });
  };

  const end = (event: ReactPointerEvent<HTMLElement>) => {
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <div
      ref={ref}
      className={floating ? "slide-pane slide-pane--float" : "slide-pane"}
      style={
        floating
          ? { left: shown.x, top: shown.y, width: shown.width, height: shown.height }
          : undefined
      }
    >
      {floating ? (
        <header
          className="slide-pane__head"
          onPointerDown={begin("move")}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
        >
          Slides
        </header>
      ) : null}
      <div className="slide-pane__body">{children}</div>
      {floating ? (
        <div
          className="slide-pane__resize"
          aria-label="Resize slides"
          onPointerDown={begin("resize")}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
        />
      ) : null}
    </div>
  );
}
