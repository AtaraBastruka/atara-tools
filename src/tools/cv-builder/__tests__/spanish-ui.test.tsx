import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import type { Locale } from "@/i18n/locales";
import CvBuilderTool from "../Tool";
import { createExampleCv } from "../example";
import { LEGACY_DRAFT_KEY } from "../storage";

const printDocument = vi.hoisted(() => vi.fn<(html: string) => Promise<void>>(() => Promise.resolve()));
vi.mock("../print", () => ({ printDocument }));

beforeEach(() => {
  printDocument.mockClear();
  window.localStorage.clear();
});

function renderIn(locale: Locale) {
  return render(
    <LocaleProvider locale={locale}>
      <CvBuilderTool />
    </LocaleProvider>,
  );
}

describe("the editor in Spanish", () => {
  it("shows its controls in Spanish", () => {
    renderIn("es");

    expect(screen.getByRole("heading", { name: /Datos personales/ })).toBeInTheDocument();
    expect(screen.getByLabelText("Nombre completo")).toBeInTheDocument();
    expect(screen.getByLabelText("Diseño")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Clásico ATS" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Carta" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Guardar como PDF" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Empezar de nuevo" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Borradores" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Agregar sección" })).toBeInTheDocument();
    expect(screen.getByText("Tu CV aparece aquí mientras escribes.")).toBeInTheDocument();
    expect(screen.getByText(/Un CV ficticio en español/)).toBeInTheDocument();
    expect(screen.queryByText("Save as PDF")).not.toBeInTheDocument();
  });

  it("shows the month picker with Spanish month names", () => {
    renderIn("es");

    // A fresh CV already opens its first job; opening the section shows it.
    fireEvent.click(screen.getByRole("button", { name: /Experiencia profesional/, expanded: false }));
    const month = screen.getAllByLabelText("Mes de inicio")[0];
    expect(within(month).getByRole("option", { name: "Enero" })).toBeInTheDocument();
    expect(within(month).getByRole("option", { name: "Diciembre" })).toBeInTheDocument();
    expect(screen.getAllByLabelText("Año de inicio")[0]).toHaveAttribute("placeholder", "Año");
  });

  it("asks for a section title in Spanish", () => {
    renderIn("es");
    fireEvent.click(screen.getByRole("button", { name: "Agregar sección" }));

    const dialog = screen.getByRole("dialog", { name: "Agregar una sección" });
    expect(within(dialog).getByText("Personas que pueden dar referencias sobre ti, con sus datos de contacto.")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Agregar sección" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Ponle un título a la sección");
  });

  it("offers Undo in Spanish after removing a section", () => {
    renderIn("es");
    fireEvent.click(screen.getByRole("button", { name: "Cargar un ejemplo" }));
    fireEvent.click(screen.getByRole("button", { name: "Eliminar Habilidades" }));

    expect(screen.getByRole("status")).toHaveTextContent("Se eliminó la sección “Habilidades”.");
    fireEvent.click(screen.getByRole("button", { name: "Deshacer" }));
    expect(screen.getByRole("region", { name: "Sección Habilidades" })).toBeInTheDocument();
  });

  it("reports a failed print in Spanish", async () => {
    printDocument.mockRejectedValueOnce(new Error("The print frame could not be opened."));
    renderIn("es");
    fireEvent.click(screen.getByRole("button", { name: "Cargar un ejemplo" }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar como PDF" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("No se pudo abrir el diálogo de impresión");
    expect(alert).not.toHaveTextContent("print frame");
  });

  it("explains a rejected photo in Spanish", async () => {
    renderIn("es");
    fireEvent.change(screen.getByLabelText("Diseño"), { target: { value: "classic-photo" } });
    const notAnImage = new File(["hello"], "notes.txt", { type: "text/plain" });
    fireEvent.change(screen.getByLabelText("Elegir una foto"), { target: { files: [notAnImage] } });

    expect(await screen.findByRole("alert")).toHaveTextContent("Ese tipo de archivo no es compatible.");
  });
});

describe("which language a CV starts in", () => {
  it("starts a brand-new CV in Spanish on the Spanish page", () => {
    renderIn("es");

    expect(screen.getByLabelText("Idioma del CV")).toHaveValue("es");
    expect(screen.getByRole("region", { name: "Sección Experiencia profesional" })).toBeInTheDocument();
  });

  it("starts a brand-new CV in English on the English page", () => {
    renderIn("en");

    expect(screen.getByLabelText("CV language")).toHaveValue("en");
    expect(screen.getByRole("region", { name: "Professional experience section" })).toBeInTheDocument();
  });

  it("keeps a saved English CV in English when it's opened on the Spanish page", () => {
    window.localStorage.setItem(LEGACY_DRAFT_KEY, JSON.stringify(createExampleCv("en")));
    renderIn("es");

    expect(screen.getByLabelText("Nombre completo")).toHaveValue("Alex J. Rivera");
    expect(screen.getByLabelText("Idioma del CV")).toHaveValue("en");
    // The editor is Spanish, the CV's own section titles stay English.
    expect(screen.getByRole("region", { name: "Sección Professional experience" })).toBeInTheDocument();
  });

  it("lets the Spanish editor write an English CV, printed in English", async () => {
    renderIn("es");
    fireEvent.change(screen.getByLabelText("Idioma del CV"), { target: { value: "en" } });
    fireEvent.change(screen.getByLabelText("Nombre completo"), { target: { value: "Ada Lovelace" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar como PDF" }));

    await waitFor(() => expect(printDocument).toHaveBeenCalledTimes(1));
    const html = printDocument.mock.calls[0][0];
    expect(html).toContain('<html lang="en">');
  });
});
