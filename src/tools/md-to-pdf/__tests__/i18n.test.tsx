import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { EXAMPLE_MARKDOWN } from "../example";
import { renderMarkdown } from "../markdown";
import { mdToPdfMessages } from "../messages";
import MdToPdfTool from "../Tool";

const printDocument = vi.hoisted(() =>
  vi.fn<(html: string) => Promise<void>>(() => Promise.resolve()),
);
vi.mock("../print", () => ({ printDocument }));
vi.mock("../math-assets", () => ({
  loadMathStyles: vi.fn(() => Promise.resolve("/*katex-styles*/")),
}));

function renderInSpanish() {
  return render(
    <LocaleProvider locale="es">
      <MdToPdfTool />
    </LocaleProvider>,
  );
}

describe("MdToPdfTool in Spanish", () => {
  beforeEach(() => {
    printDocument.mockReset();
    printDocument.mockResolvedValue(undefined);
  });

  it("labels the editor and its options in Spanish", () => {
    renderInSpanish();

    expect(screen.getByLabelText("Markdown")).toHaveAttribute(
      "placeholder",
      "# Tu documento\n\nEscribe Markdown aquí o abre un archivo .md arriba.",
    );
    expect(screen.getByRole("button", { name: "Abrir archivo .md" })).toBeInTheDocument();
    expect(screen.getByText("Tu documento aparecerá aquí mientras escribes.")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Tamaño de página" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Carta" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Estrechos" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Con serifa" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Guardar como PDF" })).toBeDisabled();
  });

  it("loads the Spanish example and previews it as a Spanish document", () => {
    renderInSpanish();
    fireEvent.click(screen.getByRole("button", { name: "Cargar ejemplo" }));

    expect((screen.getByLabelText("Markdown") as HTMLTextAreaElement).value).toContain(
      "# Informe trimestral de campo",
    );
    const srcDoc = screen.getByTitle("Vista previa del PDF").getAttribute("srcdoc") ?? "";
    expect(srcDoc).toContain('<html lang="es">');
    expect(screen.getByRole("button", { name: "Borrar" })).toBeInTheDocument();
  });

  it("falls back to a Spanish title when the document has no heading", () => {
    renderInSpanish();
    fireEvent.change(screen.getByLabelText("Markdown"), { target: { value: "Solo texto." } });

    const srcDoc = screen.getByTitle("Vista previa del PDF").getAttribute("srcdoc") ?? "";
    expect(srcDoc).toContain("<title>Documento</title>");
  });

  it("reports a failed print dialog in Spanish", async () => {
    printDocument.mockRejectedValueOnce(new Error("The print frame could not be opened."));
    renderInSpanish();
    fireEvent.click(screen.getByRole("button", { name: "Cargar ejemplo" }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar como PDF" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("No se pudo abrir el cuadro de impresión.");
    expect(alert).not.toHaveTextContent("print frame");
  });
});

describe("example documents", () => {
  // Same constructs in the same order, so both languages show the same scope.
  const shape = (markdown: string) =>
    markdown
      .split("\n")
      .map((line) => line.match(/^(#{1,6} |> |\d+\. |\s*- |\||\$\$|```|---)/)?.[1].trim() ?? null)
      .filter(Boolean);

  it("keeps the Spanish example structurally identical to the English one", () => {
    expect(shape(EXAMPLE_MARKDOWN.es)).toEqual(shape(EXAMPLE_MARKDOWN.en));
  });

  it("renders math, a table and a code block in the Spanish example", () => {
    const rendered = renderMarkdown(EXAMPLE_MARKDOWN.es);
    expect(rendered.title).toBe("Informe trimestral de campo");
    expect(rendered.hasMath).toBe(true);
    expect(rendered.html).toContain("<table");
    expect(rendered.html).toContain("<pre");
  });
});

describe("md to pdf messages", () => {
  it("has no empty Spanish string", () => {
    const walk = (value: unknown, path: string) => {
      if (typeof value === "function") walk(value("x"), path);
      else if (typeof value === "string") expect(value.trim(), path).not.toBe("");
      else for (const [key, child] of Object.entries(value as object)) walk(child, `${path}.${key}`);
    };
    walk(mdToPdfMessages.es, "es");
  });
});
