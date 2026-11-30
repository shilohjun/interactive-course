import { render } from "@testing-library/react";
import type { HighlightRegion, LectureMeta } from "../types";
import { SlideStage } from "./SlideStage";

const META: LectureMeta = {
  id: "fixture",
  title: "Fixture",
  subtitle: "",
  courseId: "fixture",
  duration: 10,
  slides: { count: 3, pdf: "slides.pdf" },
  media: { file: "fixture.mp4" },
  chapters: [],
  source: {
    instructor: "",
    course: "",
    institution: "",
    courseUrl: "",
    videoUrl: "",
    licenseNote: "",
  },
};

const REGION: HighlightRegion = {
  ref: "formula-linear-eq",
  slide: 3,
  x: 0.1,
  y: 0.2,
  w: 0.5,
  h: 0.15,
};

describe("SlideStage regions", () => {
  it("draws nothing over the page when no region is supplied", () => {
    const { container } = render(<SlideStage meta={META} baseUrl="/course/" slide={3} />);
    expect(container.querySelector("[data-region]")).toBeNull();
    expect(container.querySelector("img")?.getAttribute("src")).toContain("slides/03.webp");
  });

  it("places the named region over the slide image", () => {
    const { container } = render(
      <SlideStage meta={META} baseUrl="/course/" slide={3} region={REGION} />,
    );
    const mark = container.querySelector("[data-region='formula-linear-eq']");
    expect(mark).not.toBeNull();
    expect(mark).toHaveClass("slide-region");
    expect(mark).toHaveStyle({
      left: "10%",
      top: "20%",
      width: "50%",
      height: "15%",
    });
  });
});
