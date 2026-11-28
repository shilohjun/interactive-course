import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Chapter } from "../types";
import { RecapPanel } from "./RecapPanel";

const CHAPTERS: Chapter[] = [
  { id: "a", title: "What is linear algebra?", start: 0, slide: 1 },
  { id: "b", title: "Why is it worth studying?", start: 107, slide: 4 },
  { id: "c", title: "Everything is approximately linear", start: 167, slide: 6 },
  { id: "d", title: "Light travels in straight lines", start: 463, slide: 9 },
];

describe("RecapPanel", () => {
  it("lists real chapters and seeks to a clicked row", async () => {
    const onSeek = vi.fn();
    render(
      <RecapPanel chapters={CHAPTERS} current={CHAPTERS[2]} onSeek={onSeek} onClose={vi.fn()} />,
    );

    expect(screen.getByRole("heading", { name: /4 chapters/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /light travels/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /everything is approximately/i })).toHaveAttribute(
      "aria-current",
      "true",
    );

    await userEvent.click(screen.getByRole("button", { name: /light travels/i }));
    expect(onSeek).toHaveBeenCalledWith(463);
  });
});
