import { fireEvent, render, screen } from "@testing-library/react";
import { LocaleProvider } from "@/i18n/LocaleProvider";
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
    render(
      <LocaleProvider locale="es">
        <HomePage locale="es" />
      </LocaleProvider>,
    );
    expect(screen.getByRole("heading", { name: "Imagen" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Convertir SVG" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Convertir SVG/ })).toHaveAttribute(
      "href",
      "/es/tools/svg-convert",
    );
    expect(screen.queryByRole("heading", { name: "Image" })).not.toBeInTheDocument();
  });

  it("filters the catalog as you type, ignoring case and accents", () => {
    render(<HomePage locale="en" />);
    const search = screen.getByRole("searchbox", { name: "Search tools" });

    fireEvent.change(search, { target: { value: "PDF" } });
    expect(screen.getByRole("link", { name: /Markdown to PDF/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /CV Builder/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /SVG Convert/ })).not.toBeInTheDocument();
    // A category with nothing left disappears with its heading.
    expect(screen.queryByRole("heading", { name: "Image" })).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("2 tools");
  });

  it("finds a tool by its name in the other language", () => {
    render(<HomePage locale="en" />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "contraseñas" } });
    expect(screen.getByRole("link", { name: /Password Generator/ })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("1 tool");
  });

  it("says when nothing matches, and can clear the search", () => {
    render(<HomePage locale="en" />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "spreadsheet" } });
    expect(screen.getByText("No tools match “spreadsheet”.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByRole("link", { name: /SVG Convert/ })).toBeInTheDocument();
  });
});
