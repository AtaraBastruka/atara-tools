import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { ThemeSwitcher } from "../ThemeSwitcher";

const root = document.documentElement;

describe("ThemeSwitcher", () => {
  beforeEach(() => {
    window.localStorage.clear();
    root.removeAttribute("data-theme");
  });

  it("follows the system until a choice is made, and says so in its name", () => {
    render(<ThemeSwitcher />);
    expect(screen.getByRole("button", { name: "Color theme: System" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("applies and remembers Light or Dark, and System clears the override", () => {
    render(<ThemeSwitcher />);

    fireEvent.click(screen.getByRole("button", { name: "Color theme: System" }));
    fireEvent.click(screen.getByRole("button", { name: "Dark" }));
    expect(root).toHaveAttribute("data-theme", "dark");
    expect(window.localStorage.getItem("theme")).toBe("dark");
    // The panel closes and focus goes back to the button, now named for the choice.
    const trigger = screen.getByRole("button", { name: "Color theme: Dark" });
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole("group", { name: "Color theme" })).not.toBeInTheDocument();

    fireEvent.click(trigger);
    expect(screen.getByRole("button", { name: "Dark" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "System" }));
    expect(root).not.toHaveAttribute("data-theme");
    expect(window.localStorage.getItem("theme")).toBeNull();
  });

  it("closes on Escape and on a click elsewhere", () => {
    render(
      <div>
        <p>Outside</p>
        <ThemeSwitcher />
      </div>,
    );
    const trigger = screen.getByRole("button", { name: /Color theme/ });

    fireEvent.click(trigger);
    expect(screen.getByRole("group", { name: "Color theme" })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("group", { name: "Color theme" })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    fireEvent.pointerDown(screen.getByText("Outside"));
    expect(screen.queryByRole("group", { name: "Color theme" })).not.toBeInTheDocument();
  });
});
