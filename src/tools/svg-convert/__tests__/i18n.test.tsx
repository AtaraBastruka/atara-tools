import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { svgConvertMessages } from "../messages";
import SvgConvertTool from "../Tool";

const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>`;

class FakeImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  naturalWidth = 24;
  naturalHeight = 24;
  #src = "";
  get src() {
    return this.#src;
  }
  set src(value: string) {
    this.#src = value;
    queueMicrotask(() => this.onload?.());
  }
}

function renderInSpanish() {
  return render(
    <LocaleProvider locale="es">
      <SvgConvertTool />
    </LocaleProvider>,
  );
}

describe("SvgConvertTool in Spanish", () => {
  beforeEach(() => {
    vi.stubGlobal("Image", FakeImage);
    vi.stubGlobal("fetch", vi.fn());
    Object.assign(URL, { createObjectURL: vi.fn(() => "blob:mock-url"), revokeObjectURL: vi.fn() });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(((
      callback: (blob: Blob | null) => void,
      type?: string,
    ) => callback(new Blob(["raster"], { type }))) as unknown as HTMLCanvasElement["toBlob"]);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("explains how to start, in Spanish", () => {
    renderInSpanish();

    expect(screen.getByRole("button", { name: "Elegir SVG" })).toBeInTheDocument();
    expect(screen.getByLabelText("Elegir archivo SVG")).toBeInTheDocument();
    expect(screen.getByText(/Elige un SVG para empezar/)).toBeInTheDocument();
    expect(screen.getByText(/Si recargas la página/)).toBeInTheDocument();
  });

  it("shows the conversion controls in Spanish once an SVG is chosen", async () => {
    renderInSpanish();

    const file = new File([ICON_SVG], "icon.svg", { type: "image/svg+xml" });
    fireEvent.change(screen.getByLabelText("Elegir archivo SVG"), { target: { files: [file] } });

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Descargar PNG" })).toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "Elegir otro SVG" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Formato" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Escala" })).toBeInTheDocument();
    expect(screen.getByText("Original 24 × 24 → 48 × 48 px")).toBeInTheDocument();
    expect(screen.getByText("Vista previa")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "SVG seleccionado" })).toBeInTheDocument();
  });

  it("reports an unreadable file in Spanish", async () => {
    renderInSpanish();

    const file = new File(["not an svg"], "photo.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText("Elegir archivo SVG"), { target: { files: [file] } });

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No se pudo leer ese archivo como SVG. Prueba con otro.",
      ),
    );
  });
});

describe("svg convert messages", () => {
  it("has no empty Spanish string", () => {
    for (const [key, value] of Object.entries(svgConvertMessages.es)) {
      const text =
        typeof value === "function" ? (value as (...args: unknown[]) => string)(1, 2, 3, 4) : value;
      expect(text.trim(), key).not.toBe("");
    }
  });
});
