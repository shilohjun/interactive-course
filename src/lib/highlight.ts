import type { Cue, HighlightRegion } from "../types";

/** Boxes may kiss the far edge; a hair of float error still counts as inside. */
const EDGE = 1e-6;

/** True when the region is named and its box lies inside the slide. */
export function isDrawableRegion(region: HighlightRegion): boolean {
  if (!region || typeof region.ref !== "string" || region.ref.length === 0) return false;
  if (!Number.isInteger(region.slide) || region.slide < 1) return false;
  const { x, y, w, h } = region;
  if (![x, y, w, h].every((value) => typeof value === "number" && Number.isFinite(value))) {
    return false;
  }
  if (w <= 0 || h <= 0 || x < -EDGE || y < -EDGE) return false;
  if (x + w > 1 + EDGE || y + h > 1 + EDGE) return false;
  return true;
}

/**
 * The region to paint while `cue` is the sentence on screen.
 * Missing, unknown, off-page, or undrawable data returns null, so the player
 * keeps the page-level highlight and draws nothing extra.
 */
export function regionForCue(
  cue: Cue | null,
  regions: readonly HighlightRegion[] | undefined,
  slide: number,
): HighlightRegion | null {
  const highlight = cue?.highlight;
  if (!highlight || highlight.slide !== slide) return null;
  if (typeof highlight.ref !== "string" || highlight.ref.length === 0) return null;
  if (!Array.isArray(regions)) return null;

  for (const region of regions) {
    if (region.ref !== highlight.ref || region.slide !== slide) continue;
    if (isDrawableRegion(region)) return region;
  }
  return null;
}
