import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NotFoundPage } from "../NotFoundPage";

describe("NotFoundPage", () => {
  it("says the page doesn't exist and leads back to the catalog and every tool", () => {
    render(<NotFoundPage locale="en" />);

    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to the catalog" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "CV Builder" })).toHaveAttribute("href", "/tools/cv-builder");
  });

  it("speaks the page's language, with Spanish links", () => {
    render(<NotFoundPage locale="es" />);

    expect(screen.getByRole("heading", { level: 1, name: "Página no encontrada" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir al catálogo" })).toHaveAttribute("href", "/es");
    expect(screen.getByRole("link", { name: "Creador de CV" })).toHaveAttribute("href", "/es/tools/cv-builder");
  });
});
