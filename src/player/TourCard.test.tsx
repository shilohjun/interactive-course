import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TourCard } from "./TourCard";

describe("TourCard", () => {
  it("shows the step count, next label and calls the handlers", async () => {
    const onNext = vi.fn();
    const onExit = vi.fn();
    render(
      <TourCard
        step={1}
        total={3}
        title="The transcript"
        body="Click any line."
        onNext={onNext}
        onExit={onExit}
      />,
    );

    expect(screen.getByText("2 / 3")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next →" }));
    expect(onNext).toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Exit tour" }));
    expect(onExit).toHaveBeenCalled();
  });

  it("uses Finish on the final step", () => {
    render(
      <TourCard
        step={2}
        total={3}
        title="Done"
        body="That is all."
        onNext={vi.fn()}
        onExit={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Finish" })).toBeInTheDocument();
  });
});
