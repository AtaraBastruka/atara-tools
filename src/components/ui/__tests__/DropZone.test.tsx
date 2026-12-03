import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DropZone, matchesAccept } from "../DropZone";

const fileDrag = (file?: File) => ({ dataTransfer: { types: ["Files"], files: file ? [file] : [] } });

describe("matchesAccept", () => {
  it("matches extensions, exact types and wildcards, like <input accept>", () => {
    const md = new File(["# x"], "Notes.MD", { type: "" });
    const png = new File(["x"], "a.png", { type: "image/png" });
    expect(matchesAccept(md, ".md,.markdown,text/markdown")).toBe(true);
    expect(matchesAccept(png, "image/*")).toBe(true);
    expect(matchesAccept(png, "image/svg+xml,.svg")).toBe(false);
    expect(matchesAccept(png, "application/json, image/png")).toBe(true);
  });
});

describe("DropZone", () => {
  it("shows what dropping will do while a file is dragged over it", () => {
    render(
      <DropZone accept="image/*" onFile={vi.fn()}>
        <p>Tool</p>
      </DropZone>,
    );
    const zone = screen.getByText("Tool").parentElement as HTMLElement;

    fireEvent.dragEnter(zone, fileDrag());
    expect(screen.getByText("Drop to open")).toBeInTheDocument();
    fireEvent.dragLeave(zone, fileDrag());
    expect(screen.queryByText("Drop to open")).not.toBeInTheDocument();
  });

  it("hands over a dropped file that fits, and rejects one that doesn't", () => {
    const onFile = vi.fn();
    const onReject = vi.fn();
    render(
      <DropZone accept="image/*" onFile={onFile} onReject={onReject} label="Drop to use as the logo">
        <p>Tool</p>
      </DropZone>,
    );
    const zone = screen.getByText("Tool").parentElement as HTMLElement;
    const png = new File(["x"], "logo.png", { type: "image/png" });
    const pdf = new File(["x"], "doc.pdf", { type: "application/pdf" });

    fireEvent.dragEnter(zone, fileDrag(png));
    expect(screen.getByText("Drop to use as the logo")).toBeInTheDocument();
    fireEvent.drop(zone, fileDrag(png));
    expect(onFile).toHaveBeenCalledWith(png);
    expect(screen.queryByText("Drop to use as the logo")).not.toBeInTheDocument();

    fireEvent.drop(zone, fileDrag(pdf));
    expect(onReject).toHaveBeenCalledWith(pdf);
    expect(onFile).toHaveBeenCalledTimes(1);
  });

  it("leaves text drags alone, so text can still be dropped into a field", () => {
    const onFile = vi.fn();
    render(
      <DropZone accept="image/*" onFile={onFile}>
        <p>Tool</p>
      </DropZone>,
    );
    const zone = screen.getByText("Tool").parentElement as HTMLElement;

    fireEvent.dragEnter(zone, { dataTransfer: { types: ["text/plain"], files: [] } });
    expect(screen.queryByText("Drop to open")).not.toBeInTheDocument();
  });
});
