import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NotesPanel } from "./NotesPanel";
import { saveNotes } from "../lib/markdown";

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("NotesPanel", () => {
  it("loads an existing note and inserts a seekable time token", async () => {
    saveNotes("speyer-1a", "# Existing\n\nA line.");
    render(
      <NotesPanel lectureId="speyer-1a" time={178} onSeek={vi.fn()} onClose={vi.fn()} />,
    );

    const editor = screen.getByRole("textbox", { name: /lecture notes/i });
    expect(editor).toHaveValue("# Existing\n\nA line.");

    await userEvent.click(screen.getByRole("button", { name: /pin 2:58/i }));
    expect(editor).toHaveValue("# Existing\n\nA line.\n[2:58](#t=178)");
  });

  it("previews markdown and seeks from a time chip", async () => {
    saveNotes("speyer-1a", "## Why\n\nSee [2:58](#t=178).");
    const onSeek = vi.fn();
    render(
      <NotesPanel lectureId="speyer-1a" time={0} onSeek={onSeek} onClose={vi.fn()} />,
    );

    await userEvent.click(screen.getByRole("tab", { name: "Preview" }));
    const preview = screen.getByRole("tabpanel", { name: /rendered notes/i });
    expect(preview.querySelector("h2")?.textContent).toBe("Why");

    await userEvent.click(screen.getByRole("link", { name: "2:58" }));
    expect(onSeek).toHaveBeenCalledWith(178);
  });

  it("shows an empty preview when the note is blank", async () => {
    render(
      <NotesPanel lectureId="empty" time={0} onSeek={vi.fn()} onClose={vi.fn()} />,
    );
    await userEvent.click(screen.getByRole("tab", { name: "Preview" }));
    expect(screen.getByText(/no notes yet/i)).toBeInTheDocument();
  });
});
