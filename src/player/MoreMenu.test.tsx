import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MoreMenu } from "./MoreMenu";

describe("MoreMenu", () => {
  it("opens a menu, reports checked tools, and runs the action", async () => {
    const onInfo = vi.fn();
    const onLens = vi.fn();
    render(
      <MoreMenu
        actions={[
          { id: "info", label: "Info", onSelect: onInfo },
          { id: "lens", label: "Lens", checked: false, onSelect: onLens },
        ]}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "More" }));
    expect(screen.getByRole("menu", { name: /more lecture tools/i })).toBeInTheDocument();
    expect(screen.getByRole("menuitemcheckbox", { name: /lens/i })).toHaveAttribute(
      "aria-checked",
      "false",
    );

    await userEvent.click(screen.getByRole("menuitem", { name: "Info" }));
    expect(onInfo).toHaveBeenCalled();
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("closes on Escape", async () => {
    render(<MoreMenu actions={[{ id: "info", label: "Info", onSelect: vi.fn() }]} />);
    await userEvent.click(screen.getByRole("button", { name: "More" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
  });
});
