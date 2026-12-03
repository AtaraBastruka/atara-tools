import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/i18n/LocaleProvider";

vi.mock("next/navigation", () => ({ usePathname: () => "/es/tools/md-to-pdf" }));

import { AppShell } from "../AppShell";

describe("AppShell", () => {
  it("keeps branding and nav mounted while children change (simulated navigation)", () => {
    const { rerender } = render(
      <AppShell locale="en">
        <div>Tool A content</div>
      </AppShell>,
    );

    expect(screen.getByRole("link", { name: "Atara Tools" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Primary" })).toBeInTheDocument();
    expect(screen.getByText("Tool A content")).toBeInTheDocument();

    rerender(
      <AppShell locale="en">
        <div>Tool B content</div>
      </AppShell>,
    );

    // Shell chrome persists across the simulated navigation; only the
    // content slot swaps, unmodified by the shell itself.
    expect(screen.getByRole("link", { name: "Atara Tools" })).toBeInTheDocument();
    expect(screen.getByText("Tool B content")).toBeInTheDocument();
    expect(screen.queryByText("Tool A content")).not.toBeInTheDocument();
  });

  it("renders a theme toggle button", () => {
    render(
      <AppShell locale="en">
        <div>Content</div>
      </AppShell>,
    );

    expect(screen.getByRole("button", { name: /toggle color theme/i })).toBeInTheDocument();
  });

  it("shows its chrome in Spanish on a Spanish page", () => {
    render(
      <LocaleProvider locale="es">
        <AppShell locale="es">
          <div>Contenido</div>
        </AppShell>
      </LocaleProvider>,
    );

    expect(screen.getByRole("link", { name: "Atara Tools" })).toHaveAttribute("href", "/es");
    expect(screen.getByRole("navigation", { name: "Principal" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cambiar el tema de color" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "English" })).toHaveAttribute("href", "/tools/md-to-pdf");
    expect(screen.getByText(/Todo se ejecuta localmente en tu navegador/)).toBeInTheDocument();
  });
});
