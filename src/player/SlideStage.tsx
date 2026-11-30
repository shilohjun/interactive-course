import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { HighlightRegion, LectureMeta } from "../types";

type SlideStageProps = {
  meta: LectureMeta;
  baseUrl: string;
  slide: number;
  /** Natural size of the exported page, so the board can keep its aspect ratio. */
  onIntrinsicSize?: (width: number, height: number) => void;
  /** Show the pointer lens over this slide. */
  lens?: boolean;
  /** Region of the current sentence, or null when this page has no region data. */
  region?: HighlightRegion | null;
};

type LensPoint = {
  x: number;
  y: number;
  size: number;
  width: number;
  height: number;
};

export function SlideStage({
  meta,
  baseUrl,
  slide,
  onIntrinsicSize,
  lens = false,
  region = null,
}: SlideStageProps) {
  const src = `${baseUrl}course/lectures/${meta.id}/slides/${String(slide).padStart(2, "0")}.webp`;
  const imgRef = useRef<HTMLImageElement>(null);
  const [lensPoint, setLensPoint] = useState<LensPoint | null>(null);

  // A cached image can finish decoding before React attaches onLoad.
  useEffect(() => {
    const img = imgRef.current;
    if (!img || !img.complete) return;
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      onIntrinsicSize?.(img.naturalWidth, img.naturalHeight);
    }
  }, [src, onIntrinsicSize]);

  useEffect(() => {
    setLensPoint(null);
  }, [slide]);

  const setLensAt = (event: ReactPointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.min(Math.max(event.clientX - rect.left, 0), rect.width);
    const y = Math.min(Math.max(event.clientY - rect.top, 0), rect.height);
    const size = Math.max(110, Math.min(190, rect.width * 0.3));
    setLensPoint({ x, y, size, width: rect.width, height: rect.height });
  };

  return (
    <figure
      className={`board${lens ? " board--lens" : ""}`}
      onPointerMove={lens ? setLensAt : undefined}
      onPointerDown={
        lens
          ? (event) => {
              event.stopPropagation();
              setLensAt(event);
            }
          : undefined
      }
      onPointerLeave={
        lens
          ? (event) => {
              if (event.pointerType === "mouse") setLensPoint(null);
            }
          : undefined
      }
    >
      <img
        ref={imgRef}
        src={src}
        alt={`Slide ${slide} of ${meta.slides.count}`}
        draggable={false}
        onLoad={(event) => {
          const img = event.currentTarget;
          if (img.naturalWidth > 0 && img.naturalHeight > 0) {
            onIntrinsicSize?.(img.naturalWidth, img.naturalHeight);
          }
        }}
      />
      {region ? (
        <span
          className="slide-region"
          data-region={region.ref}
          aria-hidden="true"
          style={{
            left: `${region.x * 100}%`,
            top: `${region.y * 100}%`,
            width: `${region.w * 100}%`,
            height: `${region.h * 100}%`,
          }}
        />
      ) : null}
      {lens && lensPoint ? (
        <span
          className="board-lens"
          aria-hidden="true"
          style={{
            left: Math.min(
              Math.max(lensPoint.x - lensPoint.size / 2, 0),
              Math.max(0, lensPoint.width - lensPoint.size),
            ),
            top: Math.min(
              Math.max(lensPoint.y - lensPoint.size / 2, 0),
              Math.max(0, lensPoint.height - lensPoint.size),
            ),
            width: lensPoint.size,
            height: lensPoint.size,
            backgroundImage: `url("${src}")`,
            backgroundSize: `${lensPoint.width * 2}px ${lensPoint.height * 2}px`,
            backgroundPosition: `${-lensPoint.x * 2 + lensPoint.size / 2}px ${-lensPoint.y * 2 + lensPoint.size / 2}px`,
          }}
        >
          <span className="board-lens__label">2×</span>
        </span>
      ) : null}
    </figure>
  );
}
