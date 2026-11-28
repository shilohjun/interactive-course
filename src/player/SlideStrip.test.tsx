import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Chapter, Cue, LectureMeta } from "../types";
import { SlideStrip } from "./SlideStrip";

const META: LectureMeta = {
  id: "speyer-1a",
  title: "Introduction",
  subtitle: "",
  courseId: "speyer-214",
  duration: 841,
  slides: { count: 11, pdf: "slides.pdf" },
  media: { file: "speyer-1a.mp4" },
  chapters: [],
  source: {
    instructor: "David E. Speyer",
    course: "Math 214",
    institution: "University of Michigan",
    courseUrl: "",
    videoUrl: "",
    licenseNote: "",
  },
};

const CUES: Cue[] = [
  { start: 0, end: 30, slide: 1, text: "one" },
  { start: 32, end: 70, slide: 2, text: "two" },
  { start: 72, end: 100, slide: 3, text: "three" },
  { start: 106, end: 160, slide: 4, text: "four" },
  { start: 166, end: 200, slide: 5, text: "five" },
  { start: 262, end: 300, slide: 6, text: "six" },
  { start: 400, end: 430, slide: 7, text: "seven" },
  { start: 432, end: 450, slide: 8, text: "eight" },
  { start: 463, end: 500, slide: 9, text: "nine" },
  { start: 633, end: 700, slide: 10, text: "ten" },
  { start: 727, end: 800, slide: 11, text: "eleven" },
];

const CHAPTERS: Chapter[] = [
  { id: "a", title: "What is it?", start: 0, slide: 1 },
  { id: "b", title: "Why?", start: 106, slide: 4 },
  { id: "c", title: "Linear", start: 262, slide: 6 },
];

describe("SlideStrip", () => {
  it("renders one real frame per slide and marks the current one", () => {
    render(
      <SlideStrip
        meta={META}
        baseUrl="/course/"
        slide={6}
        cues={CUES}
        chapters={CHAPTERS}
        onSeek={vi.fn()}
      />,
    );

    expect(screen.getAllByRole("button", { name: /^go to slide/i })).toHaveLength(11);
    expect(screen.getByRole("button", { name: "Go to slide 6" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(screen.getAllByAltText("")).toHaveLength(11);
  });

  it("seeks to the first cue of a clicked frame", async () => {
    const onSeek = vi.fn();
    render(
      <SlideStrip
        meta={META}
        baseUrl="/course/"
        slide={1}
        cues={CUES}
        chapters={CHAPTERS}
        onSeek={onSeek}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Go to slide 3" }));
    expect(onSeek).toHaveBeenCalledWith(72);
  });

  it("marks chapter boundaries at the chapter's first slide", () => {
    const { container } = render(
      <SlideStrip
        meta={META}
        baseUrl="/course/"
        slide={1}
        cues={CUES}
        chapters={CHAPTERS}
        onSeek={vi.fn()}
      />,
    );
    expect(container.querySelectorAll(".filmstrip__chapter")).toHaveLength(2);
  });

  it("keeps a 134-page deck to a small window around the current page", () => {
    render(
      <SlideStrip
        meta={{ ...META, slides: { count: 134, pdf: "slides.pdf" } }}
        baseUrl="/course/"
        slide={60}
        cues={CUES}
        chapters={CHAPTERS}
        onSeek={vi.fn()}
      />,
    );
    expect(screen.getAllByRole("button", { name: /^go to slide/i })).toHaveLength(12);
    expect(screen.getByText(/showing 55–66/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Go to slide 60" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });
});
