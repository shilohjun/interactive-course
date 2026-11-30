import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import type { LectureMeta, Transcript } from "../types";
import { PlayerView } from "./PlayerView";

const META: LectureMeta = {
  id: "speyer-1a",
  title: "Introduction to linear algebra",
  subtitle: "Why do we study it?",
  courseId: "speyer-214",
  duration: 841,
  slides: { count: 11, pdf: "slides.pdf" },
  media: { file: "speyer-1a.mp4" },
  chapters: [
    { id: "what", title: "What is linear algebra?", start: 0, slide: 1 },
    { id: "why", title: "Why study it?", start: 106, slide: 4 },
    { id: "linear", title: "Everything is approximately linear", start: 262, slide: 6 },
    { id: "light", title: "Light travels in straight lines", start: 463, slide: 9 },
    { id: "data", title: "Data and nature", start: 633, slide: 10 },
  ],
  source: {
    instructor: "David E. Speyer",
    course: "Math 214 · Applied Linear Algebra",
    institution: "University of Michigan",
    courseUrl: "https://sites.lsa.umich.edu/speyer/conferences/linear-algebra-videos/",
    videoUrl: "https://www.youtube.com/watch?v=Cu5v0QY6cmk",
    licenseNote: "Public course material; no Creative Commons license is claimed.",
  },
};

const TRANSCRIPT: Transcript = {
  cues: [
    { start: 0, end: 32, slide: 1, text: "What is linear algebra, and why do we study it?" },
    { start: 33, end: 71, slide: 2, text: "Algebraically, we study linear equations." },
    { start: 72, end: 105, slide: 3, text: "Geometrically, we study flat objects." },
    { start: 106, end: 165, slide: 4, text: "Can simple concepts be interesting?" },
    { start: 166, end: 261, slide: 5, text: "Yes, and here is the first reason." },
    { start: 262, end: 399, slide: 6, text: "Everything is approximately linear." },
    { start: 400, end: 462, slide: 7, text: "This is true in the real world." },
    { start: 463, end: 632, slide: 9, text: "Light travels in straight lines." },
    { start: 633, end: 726, slide: 10, text: "Linear methods handle huge data." },
    { start: 727, end: 840, slide: 11, text: "The fundamental equations are linear." },
  ],
  // Left in on purpose: the player must ignore an outbound exercise entry.
  exercises: [
    {
      after_slide: 3,
      label: "Start a question",
      problem: "linear-1",
      url: "http://101.33.230.189/?problem=linear-1",
    },
  ],
  checkpoints: [
    {
      after_slide: 3,
      prompt: "Geometrically, what does linear algebra study?",
      options: [
        { text: "Flat objects: points, lines and planes", correct: true },
        { text: "Curved surfaces", hint: "Curved shapes only show up later." },
      ],
      explain: "The simplest geometric shapes, studied with the simplest equations.",
      ask: "Why are planes the natural object here?",
    },
  ],
  explorables: [
    {
      id: "approx-linear",
      at: 262,
      slide: 6,
      label: "Try it: everything is approximately linear",
      module: "approx-linear",
    },
  ],
};

function setup(overrides: Partial<Parameters<typeof PlayerView>[0]> = {}) {
  localStorage.removeItem("ic:v1:player-layout");
  localStorage.removeItem("ic:v1:player-drawer");
  localStorage.removeItem("ic:v1:player-split");
  localStorage.removeItem("ic:v1:player-highlights");
  const props: Parameters<typeof PlayerView>[0] = {
    meta: META,
    transcript: TRANSCRIPT,
    baseUrl: "/course/",
    time: 300,
    duration: 841,
    playing: false,
    rate: 1,
    videoRef: () => {},
    onLoadedMetadata: () => {},
    onToggle: vi.fn(),
    onSeek: vi.fn(),
    onRate: vi.fn(),
    onPause: vi.fn(),
    onPlay: vi.fn(),
    ...overrides,
  };
  const view = render(<PlayerView {...props} />);
  return { ...view, props };
}

describe("PlayerView", () => {
  it("shows the slide and active caption for the current time", () => {
    const { container } = setup();
    const image = screen.getByAltText(/slide 6 of 11/i);
    expect(image.getAttribute("src")).toContain("slides/06.webp");

    const captions = screen.getByRole("region", { name: /transcript/i });
    const active = within(captions).getByRole("button", {
      name: /everything is approximately linear/i,
    });
    expect(active).toHaveAttribute("aria-current", "true");
    // No region catalog: the page and the current sentence stay highlighted,
    // and nothing is painted on the slide.
    expect(container.querySelector("[data-region]")).toBeNull();
  });

  it("paints a region when the active cue's highlight ref resolves", () => {
    const cues = TRANSCRIPT.cues.map((cue) =>
      cue.slide === 6
        ? { ...cue, highlight: { slide: 6, ref: "approx-line" } }
        : cue,
    );
    const { container } = setup({
      transcript: {
        ...TRANSCRIPT,
        cues,
        highlights: [{ ref: "approx-line", slide: 6, x: 0.2, y: 0.3, w: 0.4, h: 0.2 }],
      },
    });
    const mark = container.querySelector("[data-region='approx-line']");
    expect(mark).toHaveStyle({ left: "20%", top: "30%", width: "40%", height: "20%" });
    const captions = screen.getByRole("region", { name: /transcript/i });
    expect(
      within(captions).getByRole("button", { name: /everything is approximately linear/i }),
    ).toHaveAttribute("aria-current", "true");
  });

  it("ignores region data that does not belong to the page on screen", () => {
    const cues = TRANSCRIPT.cues.map((cue) =>
      cue.slide === 6
        ? { ...cue, highlight: { slide: 9, ref: "light-ray" } }
        : cue,
    );
    const { container } = setup({
      transcript: {
        ...TRANSCRIPT,
        cues,
        highlights: [{ ref: "light-ray", slide: 9, x: 0.1, y: 0.1, w: 0.2, h: 0.2 }],
      },
    });
    expect(screen.getByAltText(/slide 6 of 11/i)).toBeInTheDocument();
    expect(container.querySelector("[data-region]")).toBeNull();
  });

  it("seeks when a chapter is clicked", async () => {
    const { props } = setup();
    await userEvent.click(screen.getByRole("button", { name: "Chapters" }));
    const chapters = screen.getByRole("navigation", { name: /chapters/i });
    await userEvent.click(
      within(chapters).getByRole("button", { name: /light travels in straight lines/i }),
    );
    expect(props.onSeek).toHaveBeenCalledWith(463);
  });

  it("seeks from the time ruler", () => {
    const { props } = setup();
    const ruler = screen.getByRole("slider", { name: "Seek" });
    fireEvent.change(ruler, { target: { value: "420" } });
    expect(props.onSeek).toHaveBeenCalledWith(420);
  });

  it("steps forward to the first cue of the next slide", async () => {
    const { props } = setup();
    await userEvent.click(screen.getByRole("button", { name: /next slide/i }));
    expect(props.onSeek).toHaveBeenCalledWith(400);
  });

  it("never crashes on an empty transcript", () => {
    setup({ transcript: { cues: [], exercises: [], explorables: [] } });
    const image = screen.getByAltText(/slide 1 of 11/i);
    expect(image.getAttribute("src")).toContain("slides/01.webp");
    const captions = screen.getByRole("region", { name: /transcript/i });
    expect(captions.querySelector('[aria-current="true"]')).toBeNull();
  });

  it("ignores exercise entries in the pack instead of jumping out of the player", () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    setup({ time: 80 });
    expect(screen.queryByRole("link", { name: /start a question/i })).toBeNull();
    expect(screen.queryByText(/101\.33\.230\.189/)).toBeNull();
    expect(open).not.toHaveBeenCalled();
    // The in-player checkpoint keeps that corner instead.
    expect(screen.getByRole("complementary", { name: /checkpoint question/i })).toBeTruthy();
    open.mockRestore();
  });

  it("lets the reader dismiss a checkpoint for the lecture", async () => {
    const { rerender, props } = setup({ time: 80 });
    const card = screen.getByRole("complementary", { name: /checkpoint question/i });
    await userEvent.click(within(card).getByRole("button", { name: /dismiss question/i }));
    expect(screen.queryByRole("complementary", { name: /checkpoint question/i })).toBeNull();

    // Leaving the slide and coming back does not bring the card back.
    rerender(<PlayerView {...props} time={300} />);
    rerender(<PlayerView {...props} time={80} />);
    expect(screen.queryByRole("complementary", { name: /checkpoint question/i })).toBeNull();
  });

  it("pauses for the explorable and restores time and play state on close", async () => {
    const { props } = setup({ playing: true });
    await userEvent.click(screen.getByRole("button", { name: /try it/i }));
    expect(props.onPause).toHaveBeenCalled();
    const dialog = screen.getByRole("dialog", { name: /explorable/i });
    await userEvent.click(within(dialog).getByRole("button", { name: /close/i }));
    expect(props.onSeek).toHaveBeenCalledWith(300);
    expect(props.onPlay).toHaveBeenCalled();
  });

  it("opens the notes panel from the top bar", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Notes" }));
    const notes = screen.getByRole("region", { name: /lecture notes/i });
    expect(notes).toBeInTheDocument();
    expect(within(notes).getByRole("textbox", { name: /lecture notes, markdown/i })).toBeInTheDocument();
  });

  it("moves Info and video into the More menu", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "More" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Info" }));
    expect(screen.getByRole("region", { name: /about this lecture/i })).toBeInTheDocument();
  });

  it("starts a presenter-paced tour at the beginning and moves to the transcript", async () => {
    const { props } = setup();
    await userEvent.click(screen.getByRole("button", { name: "More" }));
    await userEvent.click(screen.getByRole("menuitem", { name: /guided tour/i }));

    expect(props.onPause).toHaveBeenCalled();
    expect(props.onSeek).toHaveBeenCalledWith(0);
    expect(screen.getByRole("dialog", { name: /guided tour/i })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Next →" }));
    expect(props.onSeek).toHaveBeenLastCalledWith(262);
    expect(screen.getByRole("region", { name: /transcript/i })).toBeInTheDocument();
  });

  it("turns on the lens and closes it from its HUD", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "More" }));
    await userEvent.click(screen.getByRole("menuitemcheckbox", { name: /lens/i }));
    expect(screen.getByText(/lens · 2×/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /close lens/i }));
    expect(screen.queryByText(/lens · 2×/i)).toBeNull();
  });

  it("shows the real chapters in the recap and seeks from a row", async () => {
    const { props } = setup();
    await userEvent.click(screen.getByRole("button", { name: "More" }));
    await userEvent.click(screen.getByRole("menuitem", { name: /recap/i }));
    const recap = screen.getByRole("region", { name: /lecture recap/i });
    expect(within(recap).getByRole("heading", { name: /5 chapters/i })).toBeInTheDocument();
    await userEvent.click(within(recap).getByRole("button", { name: /light travels/i }));
    expect(props.onSeek).toHaveBeenCalledWith(463);
  });
});

describe("player layout and drawer", () => {
  it("starts on slides and switches to video and side by side from the top bar", async () => {
    const { container } = setup();
    const layout = screen.getByRole("group", { name: "Layout" });
    expect(within(layout).getByRole("button", { name: "Slides" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(container.querySelector("main")).toHaveAttribute("data-layout", "slides");

    await userEvent.click(within(layout).getByRole("button", { name: "Video" }));
    expect(within(layout).getByRole("button", { name: "Video" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(container.querySelector("main")).toHaveAttribute("data-layout", "video");
    expect(container.querySelector(".slide-pane--float")).not.toBeNull();
    expect(container.querySelector(".stage-video video")).not.toBeNull();

    await userEvent.click(within(layout).getByRole("button", { name: "Side by side" }));
    expect(container.querySelector("main")).toHaveAttribute("data-layout", "dual");
    expect(screen.getByRole("separator", { name: "Resize video and slides" })).toHaveAttribute(
      "aria-valuenow",
      "50",
    );
  });

  it("moves the divider with the keyboard and remembers the layout", async () => {
    const { props, unmount } = setup();
    await userEvent.click(screen.getByRole("button", { name: "Side by side" }));
    const separator = screen.getByRole("separator", { name: "Resize video and slides" });
    separator.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(separator).toHaveAttribute("aria-valuenow", "55");

    unmount();
    render(<PlayerView {...props} />);
    expect(screen.getByRole("main")).toHaveAttribute("data-layout", "dual");
    expect(screen.getByRole("separator", { name: "Resize video and slides" })).toHaveAttribute(
      "aria-valuenow",
      "55",
    );
  });

  it("collapses the drawer to a rail and opens chapters from that rail", async () => {
    const { props } = setup();
    expect(screen.getByRole("region", { name: /^transcript$/i })).toBeInTheDocument();

    const drawer = screen.getByRole("complementary", { name: "Lecture drawer" });
    await userEvent.click(within(drawer).getByRole("button", { name: "Transcript" }));
    expect(screen.queryByRole("region", { name: /^transcript$/i })).toBeNull();
    expect(drawer).toHaveAttribute("data-state", "collapsed");
    expect(within(drawer).getByRole("button", { name: "Chapters" })).toBeInTheDocument();

    await userEvent.click(within(drawer).getByRole("button", { name: "Chapters" }));
    expect(drawer).toHaveAttribute("data-state", "open");
    const chapters = screen.getByRole("navigation", { name: /chapters/i });
    await userEvent.click(
      within(chapters).getByRole("button", { name: /light travels in straight lines/i }),
    );
    expect(props.onSeek).toHaveBeenCalledWith(463);
  });

  it("keeps questions and the tutor inside the drawer", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const { props } = setup({ time: 80 });
    const drawer = screen.getByRole("complementary", { name: "Lecture drawer" });
    await userEvent.click(within(drawer).getByRole("button", { name: "Questions" }));

    const questions = screen.getByRole("region", { name: "Questions" });
    expect(within(questions).getByRole("complementary", { name: /checkpoint question/i })).toBeTruthy();
    expect(screen.getAllByRole("complementary", { name: /checkpoint question/i })).toHaveLength(1);
    expect(within(questions).queryByRole("link")).toBeNull();

    await userEvent.click(within(questions).getByRole("button", { name: /after slide 3/i }));
    expect(props.onSeek).toHaveBeenCalledWith(72);

    await userEvent.click(within(drawer).getByRole("button", { name: "Tutor" }));
    const tutor = within(drawer).getByRole("region", { name: "Tutor" });
    expect(tutor).toBeInTheDocument();
    expect(within(tutor).queryByRole("link", { name: /http/i })).toBeNull();
    expect(open).not.toHaveBeenCalled();
    open.mockRestore();
  });

  it("still flips the highlighted slide from the clock in video and side-by-side layouts", async () => {
    const cues = TRANSCRIPT.cues.map((cue) =>
      cue.slide === 6 ? { ...cue, highlight: { slide: 6, ref: "approx-line" } } : cue,
    );
    const transcript = {
      ...TRANSCRIPT,
      cues,
      highlights: [{ ref: "approx-line", slide: 6, x: 0.2, y: 0.3, w: 0.4, h: 0.2 }],
    };
    const { props, rerender, container } = setup({ transcript });

    await userEvent.click(screen.getByRole("button", { name: "Video" }));
    expect(container.querySelector(".slide-pane--float [data-region='approx-line']")).not.toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Go to slide 9" }));
    expect(props.onSeek).toHaveBeenCalledWith(463);

    rerender(<PlayerView {...props} transcript={transcript} time={463} />);
    expect(screen.getByAltText(/slide 9 of 11/i)).toBeInTheDocument();
    expect(container.querySelector("[data-region]")).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Side by side" }));
    rerender(<PlayerView {...props} transcript={transcript} time={300} />);
    expect(screen.getByAltText(/slide 6 of 11/i)).toBeInTheDocument();
    expect(container.querySelector(".stage[data-layout='dual'] [data-region='approx-line']")).not.toBeNull();
  });

  it("turns region boxes off in every layout and remembers that choice", async () => {
    const cues = TRANSCRIPT.cues.map((cue) =>
      cue.slide === 6 ? { ...cue, highlight: { slide: 6, ref: "approx-line" } } : cue,
    );
    const transcript = {
      ...TRANSCRIPT,
      cues,
      highlights: [{ ref: "approx-line", slide: 6, x: 0.2, y: 0.3, w: 0.4, h: 0.2 }],
    };
    const { container, props, unmount } = setup({ transcript });
    const toggle = screen.getByRole("button", { name: "Highlights" });
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(container.querySelector("[data-region='approx-line']")).not.toBeNull();

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(container.querySelector("[data-region]")).toBeNull();
    expect(screen.getByAltText(/slide 6 of 11/i)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Video" }));
    expect(container.querySelector("[data-region]")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Side by side" }));
    expect(container.querySelector("[data-region]")).toBeNull();

    unmount();
    const again = render(<PlayerView {...props} transcript={transcript} />);
    expect(screen.getByRole("button", { name: "Highlights" })).toHaveAttribute("aria-pressed", "false");
    expect(again.container.querySelector("[data-region]")).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Highlights" }));
    expect(again.container.querySelector("[data-region='approx-line']")).not.toBeNull();
  });
});
