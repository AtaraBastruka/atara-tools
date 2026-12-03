import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { passwordGeneratorMessages } from "../messages";
import { recentsStore } from "../recents";
import PasswordGeneratorTool from "../Tool";

function renderInSpanish() {
  return render(
    <LocaleProvider locale="es">
      <PasswordGeneratorTool />
    </LocaleProvider>,
  );
}

describe("PasswordGeneratorTool in Spanish", () => {
  beforeEach(() => {
    recentsStore.clear();
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
  });

  it("labels its controls in Spanish", () => {
    renderInSpanish();

    expect(screen.getByRole("button", { name: "Recientes" })).toBeInTheDocument();
    expect(screen.getByLabelText("Longitud: 16")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Caracteres" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Mayúsculas (A-Z)" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Símbolos (!@#$...)" })).not.toBeChecked();
    expect(screen.getByLabelText("Resultado")).toHaveAttribute(
      "placeholder",
      "Haz clic en Generar para crear una contraseña",
    );
    expect(screen.getByRole("button", { name: "Copiar" })).toBeDisabled();
  });

  it("warns in Spanish when no character type is selected", () => {
    renderInSpanish();

    for (const name of ["Mayúsculas (A-Z)", "Minúsculas (a-z)", "Números (0-9)"]) {
      fireEvent.click(screen.getByRole("checkbox", { name }));
    }

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Elige al menos un tipo de carácter para generar una contraseña.",
    );
    expect(screen.getByRole("button", { name: "Generar" })).toBeDisabled();
  });

  it("counts recents and shows the recents dialog in Spanish", async () => {
    renderInSpanish();

    fireEvent.click(screen.getByRole("button", { name: "Generar" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Recientes (1)" })).toBeInTheDocument(),
    );

    fireEvent.click(screen.getByRole("button", { name: "Recientes (1)" }));
    const dialog = screen.getByRole("dialog", { name: "Recientes" });
    expect(dialog).toHaveTextContent("No es un gestor de contraseñas");
    expect(screen.getByRole("button", { name: "Borrar todo" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Cerrar el diálogo" })).toBeInTheDocument();
  });
});

describe("password generator messages", () => {
  it("has no empty Spanish string", () => {
    for (const [key, value] of Object.entries(passwordGeneratorMessages.es)) {
      const text =
        typeof value === "function" ? (value as (...args: unknown[]) => string)(3) : value;
      expect(text.trim(), key).not.toBe("");
    }
  });
});
