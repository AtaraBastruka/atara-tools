import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { imageCropMessages } from "../messages";
import ImageCropTool from "../Tool";

class FakeImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  naturalWidth = 400;
  naturalHeight = 200;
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
      <ImageCropTool />
    </LocaleProvider>,
  );
}

async function selectImage() {
  const file = new File(["fake-image-bytes"], "photo.png", { type: "image/png" });
  fireEvent.change(screen.getByLabelText("Elegir archivo de imagen"), { target: { files: [file] } });
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Descargar recorte" })).toBeInTheDocument(),
  );
}

describe("ImageCropTool in Spanish", () => {
  beforeEach(() => {
    vi.stubGlobal("Image", FakeImage);
    vi.stubGlobal("fetch", vi.fn());
    Object.assign(URL, { createObjectURL: vi.fn(() => "blob:mock-url"), revokeObjectURL: vi.fn() });
    // No 2D context: the live preview quietly stays on "Actualizando…",
    // which is all these tests need, without jsdom's canvas warnings.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("explains how to start, in Spanish", () => {
    renderInSpanish();

    expect(screen.getByRole("button", { name: "Elegir imagen" })).toBeInTheDocument();
    expect(screen.getByText(/Elige una imagen para empezar/)).toBeInTheDocument();
    expect(screen.getByText(/Si recargas la página/)).toBeInTheDocument();
  });

  it("names the presets, the crop region and its handles in Spanish", async () => {
    renderInSpanish();
    await selectImage();

    expect(screen.getByRole("group", { name: "Proporción" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Libre" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "1:1 (cuadrado)" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Forma" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Rectángulo redondeado" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Área de recorte" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Ajustar el recorte desde/ })).toHaveLength(8);
    expect(screen.getByRole("img", { name: "Imagen seleccionada para recortar" })).toBeInTheDocument();
    expect(screen.getByText("Vista previa")).toBeInTheDocument();
  });

  it("disables the other proportions when Círculo is chosen", async () => {
    renderInSpanish();
    await selectImage();

    fireEvent.click(screen.getByRole("radio", { name: "Círculo" }));

    expect(screen.getByRole("radio", { name: "1:1 (cuadrado)" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Libre" })).toBeDisabled();
  });
});

describe("image crop messages", () => {
  it("has no empty Spanish string", () => {
    const walk = (value: unknown, path: string) => {
      if (typeof value === "string") {
        expect(value.trim(), path).not.toBe("");
      } else {
        for (const [key, child] of Object.entries(value as object)) walk(child, `${path}.${key}`);
      }
    };
    walk(imageCropMessages.es, "es");
  });
});
