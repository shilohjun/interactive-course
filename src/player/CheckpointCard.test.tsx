import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import type { Checkpoint } from "../types";
import { CheckpointCard } from "./CheckpointCard";

const CHECKPOINT: Checkpoint = {
  after_slide: 2,
  prompt: "Which of these is a linear equation?",
  options: [
    { text: "5x + 3y + z = 7", correct: true },
    { text: "x² + y = 1", hint: "One variable is squared." },
    { text: "sin(x) = 0.5", hint: "The variable sits inside a function." },
  ],
  explain: "First power times a constant, added up.",
  ask: "Why is x·y not linear?",
};

function setup(overrides: Partial<Checkpoint> = {}) {
  const props = {
    checkpoint: { ...CHECKPOINT, ...overrides },
    onAsk: vi.fn(),
    onDismiss: vi.fn(),
  };
  return { ...render(<CheckpointCard {...props} />), props };
}

describe("CheckpointCard", () => {
  it("shows the prompt and every option", () => {
    setup();
    expect(screen.getByText(/which of these is a linear equation/i)).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /5x|sin|squared|xc2|x²/i })).toHaveLength(3);
  });

  it("answers a wrong pick with that option's hint, not the explanation", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "x² + y = 1" }));
    expect(screen.getByRole("status").textContent).toContain("One variable is squared.");
    expect(screen.queryByText(/First power times a constant/i)).toBeNull();
  });

  it("lets the reader try again after a wrong pick", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "x² + y = 1" }));
    expect(screen.getByRole("button", { name: "5x + 3y + z = 7" })).not.toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "5x + 3y + z = 7" }));
    expect(screen.getByText(/First power times a constant/i)).toBeTruthy();
    expect(screen.queryByRole("status", { name: /squared/i })).toBeNull();
  });

  it("locks the options and shows the explanation once solved", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "5x + 3y + z = 7" }));
    expect(screen.getByRole("button", { name: "x² + y = 1" })).toBeDisabled();
    expect(screen.getByText(/First power times a constant/i)).toBeTruthy();
  });

  it("hands the check to the tutor", async () => {
    const { props } = setup();
    await userEvent.click(screen.getByRole("button", { name: /stuck\? ask the tutor/i }));
    expect(props.onAsk).toHaveBeenCalledWith("Why is x·y not linear?");
  });

  it("can be dismissed", async () => {
    const { props } = setup();
    await userEvent.click(screen.getByRole("button", { name: /dismiss question/i }));
    expect(props.onDismiss).toHaveBeenCalled();
  });
});
