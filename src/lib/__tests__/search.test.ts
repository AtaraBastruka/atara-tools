import { describe, expect, it } from "vitest";
import { matchesQuery, normalizeForSearch } from "../search";

describe("catalog search", () => {
  it("ignores case and accents", () => {
    const text = normalizeForSearch("Recortar IMAGEN — Imágenes locales");
    expect(matchesQuery(text, "imagenes")).toBe(true);
    expect(matchesQuery(text, "RECORTAR")).toBe(true);
  });

  it("needs every word, in any order", () => {
    const text = normalizeForSearch("Markdown to PDF");
    expect(matchesQuery(text, "pdf markdown")).toBe(true);
    expect(matchesQuery(text, "pdf image")).toBe(false);
  });

  it("matches everything for an empty query", () => {
    expect(matchesQuery("anything", "   ")).toBe(true);
  });
});
