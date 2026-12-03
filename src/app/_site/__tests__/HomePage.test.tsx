import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HomePage } from "../HomePage";

describe("HomePage", () => {
  it("renders the site title", () => {
    render(<HomePage locale="en" />);
    expect(screen.getByRole("heading", { name: "Atara Tools" })).toBeInTheDocument();
  });

  it("lists SVG Convert under Image, linking to the unprefixed English URL", () => {
    render(<HomePage locale="en" />);
    expect(screen.getByRole("heading", { name: "Image" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "SVG Convert" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /SVG Convert/ })).toHaveAttribute(
      "href",
      "/tools/svg-convert",
    );
  });

  it("shows the catalog in Spanish, linking to the /es pages", () => {
    render(<HomePage locale="es" />);
    expect(screen.getByRole("heading", { name: "Imagen" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Convertir SVG" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Convertir SVG/ })).toHaveAttribute(
      "href",
      "/es/tools/svg-convert",
    );
    expect(screen.queryByRole("heading", { name: "Image" })).not.toBeInTheDocument();
  });
});
