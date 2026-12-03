import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { messages, signatureWords } from "../messages";
import { computeSignatureLayout } from "../render";
import {
  buildSignatureHtml,
  DEFAULT_ACCENT,
  DEFAULT_BACKGROUND,
  deriveContactItems,
  derivePalette,
  EXAMPLE_SIGNATURE,
  EXAMPLE_SIGNATURES,
} from "../signature";
import EmailSignatureTool from "../Tool";

function renderInSpanish() {
  return render(
    <LocaleProvider locale="es">
      <EmailSignatureTool />
    </LocaleProvider>,
  );
}

function mockClipboard(writeText = vi.fn(() => Promise.resolve())) {
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText, write: vi.fn(() => Promise.resolve()) },
    configurable: true,
    writable: true,
  });
  Reflect.deleteProperty(globalThis as Record<string, unknown>, "ClipboardItem");
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Spanish strings", () => {
  // Called with sample arguments so a message written as a function is
  // checked too, not just skipped for not being a string. Strings work for
  // every one of them: the numeric ones only interpolate theirs.
  const SAMPLE_ARGS = ["2", "1200", "600"];

  function values(bundle: Record<string, unknown>): [string, string][] {
    return Object.entries(bundle).map(([key, value]) => [
      key,
      typeof value === "function" ? String(value(...SAMPLE_ARGS)) : String(value),
    ]);
  }

  it("has no empty UI string", () => {
    for (const [key, value] of values(messages.es)) {
      expect(value.trim(), key).not.toBe("");
    }
  });

  it("has no empty word for the generated signature", () => {
    for (const [key, value] of values(signatureWords.es)) {
      expect(value.trim(), key).not.toBe("");
    }
  });

  it("points the copy-failure hint at the button's actual Spanish label", () => {
    expect(messages.es.signatureCopyFailed).toContain(`“${messages.es.copyHtml}”`);
  });
});

describe("Email Signature in Spanish", () => {
  it("labels the form, the actions and the backdrop options in Spanish", () => {
    renderInSpanish();

    expect(screen.getByRole("heading", { name: "Vista previa" })).toBeInTheDocument();
    expect(screen.getByText(/Tu firma aparecerá aquí/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copiar firma" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Copiar código HTML" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Descargar PNG" })).toBeDisabled();
    expect(screen.getByLabelText("Nombre completo")).toHaveAttribute("placeholder", "Alex Rivera");
    expect(screen.getByLabelText("Cargo")).toHaveAttribute("placeholder", "Líder de diseño");
    expect(screen.getByLabelText("Correo electrónico")).toBeInTheDocument();
    expect(screen.getByLabelText("Color de fondo")).toBeInTheDocument();
    expect(screen.getByLabelText("Selector de color de acento")).toBeInTheDocument();
    expect(screen.getByLabelText("Elegir archivo del logotipo")).toBeInTheDocument();
    expect(screen.getByLabelText("Bordes transparentes")).toBeInTheDocument();
    expect(screen.getByText(/Con 2× se exporta a 1200 px de ancho/)).toBeInTheDocument();
    expect(screen.queryByText("Preview")).not.toBeInTheDocument();
  });

  it("loads the Spanish example, with Spanish captions inside the signature itself", () => {
    renderInSpanish();
    fireEvent.click(screen.getByRole("button", { name: "Cargar ejemplo" }));

    expect(screen.getByText("LÍDER DE DISEÑO")).toBeInTheDocument();
    expect(screen.getByText("ESTUDIO DE DISEÑO E INGENIERÍA")).toBeInTheDocument();
    expect(screen.getByText("TELÉFONO")).toBeInTheDocument();
    expect(screen.getByText("CORREO")).toBeInTheDocument();
    expect(screen.getByText("DIRECCIÓN")).toBeInTheDocument();
    expect(screen.queryByText("PHONE")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Borrar todos los campos" })).toBeInTheDocument();
  });

  it("names the light/dark surface options in Spanish once the box is off", async () => {
    renderInSpanish();
    fireEvent.click(screen.getByLabelText(/Sin recuadro de fondo/));

    await waitFor(() => {
      expect(screen.getByRole("radio", { name: "claro" })).toBeChecked();
    });
    expect(screen.getByRole("radio", { name: "oscuro" })).toBeInTheDocument();
    expect(screen.getByText(/el PNG es transparente/)).toBeInTheDocument();
  });

  it("reports a successful copy in Spanish", async () => {
    mockClipboard();
    renderInSpanish();
    fireEvent.click(screen.getByRole("button", { name: "Cargar ejemplo" }));
    fireEvent.click(screen.getByRole("button", { name: "Copiar código HTML" }));

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent("Código HTML copiado.");
    });
  });

  it("reports a failed copy in Spanish", async () => {
    mockClipboard(vi.fn(() => Promise.reject(new Error("denied"))));
    renderInSpanish();
    fireEvent.click(screen.getByRole("button", { name: "Cargar ejemplo" }));
    fireEvent.click(screen.getByRole("button", { name: "Copiar firma" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/No se pudo copiar/);
    });
  });
});

describe("generated signature words", () => {
  const palette = derivePalette(DEFAULT_BACKGROUND, DEFAULT_ACCENT);

  it("captions contacts in the requested language, English by default", () => {
    expect(deriveContactItems(EXAMPLE_SIGNATURE).map((item) => item.label)).toEqual([
      "Phone",
      "Email",
      "Address",
    ]);
    expect(deriveContactItems(EXAMPLE_SIGNATURE, "es").map((item) => item.label)).toEqual([
      "Teléfono",
      "Correo",
      "Dirección",
    ]);
  });

  it("puts the Spanish captions in the HTML, leaving what the person typed alone", () => {
    const html = buildSignatureHtml(EXAMPLE_SIGNATURE, palette, "boxed", "es");

    expect(html).toContain("TELÉFONO");
    expect(html).not.toContain("PHONE");
    // The English example's own text is the person's, so it stays English.
    expect(html).toContain("PRODUCT DESIGNER");
  });

  it("falls back to a Spanish alt text for a logo with no company name", () => {
    const html = buildSignatureHtml(
      { ...EXAMPLE_SIGNATURES.es, company: "", logoUrl: "https://example.com/logo.png" },
      palette,
      "boxed",
      "es",
    );
    expect(html).toContain('alt="Logotipo"');
  });

  it("draws the same Spanish captions into the PNG layout", () => {
    const layout = computeSignatureLayout(EXAMPLE_SIGNATURE, 0.28, "boxed", undefined, "es");
    const labels = layout.contactRows.flat().map((item) => item.label);
    expect(labels).toEqual(["Teléfono", "Correo", "Dirección"]);
  });
});
