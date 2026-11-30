import type { Cue, HighlightRegion } from "../types";
import { isDrawableRegion, regionForCue } from "./highlight";

const REGION: HighlightRegion = {
  ref: "formula-linear-eq",
  slide: 3,
  x: 0.12,
  y: 0.34,
  w: 0.5,
  h: 0.12,
};

const CUE: Cue = {
  start: 12,
  end: 18,
  slide: 3,
  text: "A linear equation looks like this.",
  highlight: { slide: 3, ref: "formula-linear-eq" },
};

describe("isDrawableRegion", () => {
  it("accepts a box that sits inside the slide", () => {
    expect(isDrawableRegion(REGION)).toBe(true);
    expect(isDrawableRegion({ ...REGION, x: 0, y: 0, w: 1, h: 1 })).toBe(true);
  });

  it("rejects a box that leaves the slide or has no area", () => {
    expect(isDrawableRegion({ ...REGION, w: 0 })).toBe(false);
    expect(isDrawableRegion({ ...REGION, h: -0.1 })).toBe(false);
    expect(isDrawableRegion({ ...REGION, x: 0.8, w: 0.3 })).toBe(false);
    expect(isDrawableRegion({ ...REGION, y: -0.01 })).toBe(false);
    expect(isDrawableRegion({ ...REGION, x: Number.NaN })).toBe(false);
    expect(isDrawableRegion({ ...REGION, ref: "" })).toBe(false);
    expect(isDrawableRegion({ ...REGION, slide: 0 })).toBe(false);
  });
});

describe("regionForCue", () => {
  it("returns null when the lecture has no region data", () => {
    expect(regionForCue({ ...CUE, highlight: undefined }, [REGION], 3)).toBeNull();
    expect(regionForCue(CUE, undefined, 3)).toBeNull();
    expect(regionForCue(CUE, [], 3)).toBeNull();
    expect(regionForCue(null, [REGION], 3)).toBeNull();
  });

  it("resolves the reserved highlight ref to its box on the current page", () => {
    expect(regionForCue(CUE, [REGION], 3)).toEqual(REGION);
  });

  it("does not draw a region whose ref or page does not match", () => {
    expect(regionForCue(CUE, [{ ...REGION, ref: "other" }], 3)).toBeNull();
    expect(regionForCue(CUE, [{ ...REGION, slide: 4 }], 3)).toBeNull();
    expect(regionForCue(CUE, [REGION], 2)).toBeNull();
    expect(
      regionForCue({ ...CUE, highlight: { slide: 4, ref: REGION.ref } }, [REGION], 3),
    ).toBeNull();
  });

  it("skips a bad box and uses the first drawable match", () => {
    const broken = { ...REGION, w: 2 };
    const later = { ...REGION, x: 0.2 };
    expect(regionForCue(CUE, [broken, later], 3)).toEqual(later);
  });
});
