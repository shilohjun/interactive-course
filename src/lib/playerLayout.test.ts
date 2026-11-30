import {
  parseDrawer,
  parseHighlights,
  parseLayout,
  parseSplit,
} from "./playerLayout";

describe("parseLayout", () => {
  it("defaults to slides when nothing valid is stored", () => {
    expect(parseLayout(null)).toBe("slides");
    expect(parseLayout("")).toBe("slides");
    expect(parseLayout("grid")).toBe("slides");
  });

  it("accepts the three player layouts", () => {
    expect(parseLayout("slides")).toBe("slides");
    expect(parseLayout("video")).toBe("video");
    expect(parseLayout("dual")).toBe("dual");
  });
});

describe("parseDrawer", () => {
  it("returns null when the reader has no saved drawer", () => {
    expect(parseDrawer(null)).toBeNull();
    expect(parseDrawer("nope")).toBeNull();
  });

  it("remembers a closed drawer or a known panel", () => {
    expect(parseDrawer("closed")).toBe("closed");
    expect(parseDrawer("transcript")).toBe("transcript");
    expect(parseDrawer("questions")).toBe("questions");
    expect(parseDrawer("tutor")).toBe("tutor");
  });
});

describe("parseHighlights", () => {
  it("defaults to on when nothing valid is stored", () => {
    expect(parseHighlights(null)).toBe(true);
    expect(parseHighlights("")).toBe(true);
    expect(parseHighlights("maybe")).toBe(true);
  });

  it("reads an explicit on or off", () => {
    expect(parseHighlights("on")).toBe(true);
    expect(parseHighlights("off")).toBe(false);
  });
});

describe("parseSplit", () => {
  it("defaults to an even split and stays inside the drag range", () => {
    expect(parseSplit(null)).toBe(0.5);
    expect(parseSplit("nope")).toBe(0.5);
    expect(parseSplit("0.1")).toBe(0.25);
    expect(parseSplit("0.9")).toBe(0.75);
    expect(parseSplit("0.62")).toBeCloseTo(0.62);
  });
});
