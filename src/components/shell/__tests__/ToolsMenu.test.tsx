import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/tools/md-to-pdf" }));

import { ToolsMenu, type ToolsMenuGroup } from "../ToolsMenu";

const GROUPS: ToolsMenuGroup[] = [
  { label: "Image", tools: [{ slug: "image-crop", title: "Image Crop", href: "/tools/image-crop" }] },
  {
    label: "Content",
    tools: [
      { slug: "md-to-pdf", title: "Markdown to PDF", href: "/tools/md-to-pdf" },
      { slug: "cv-builder", title: "CV Builder", href: "/tools/cv-builder" },
    ],
  },
];

describe("ToolsMenu", () => {
  it("lists every tool by category and marks the page you are on", () => {
    render(<ToolsMenu groups={GROUPS} />);
    const trigger = screen.getByRole("button", { name: "Tools" });
    expect(screen.queryByRole("link", { name: "CV Builder" })).not.toBeInTheDocument();

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const content = screen.getByRole("group", { name: "Content" });
    expect(within(content).getByRole("link", { name: "CV Builder" })).toHaveAttribute("href", "/tools/cv-builder");
    expect(within(content).getByRole("link", { name: "Markdown to PDF" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Image Crop" })).not.toHaveAttribute("aria-current");
  });

  it("closes after a tool is picked, and on Escape", () => {
    render(<ToolsMenu groups={GROUPS} />);
    const trigger = screen.getByRole("button", { name: "Tools" });

    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("link", { name: "Image Crop" }));
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(trigger);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("link", { name: "Image Crop" })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
