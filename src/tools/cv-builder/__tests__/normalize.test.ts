import { describe, expect, it } from "vitest";
import { createExampleCv } from "../example";
import { createEmptyCv, isCvBlank, type EntriesSection, type ItemsSection } from "../model";
import { normalizeCv, parseCvJson } from "../normalize";

const PNG_PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkqPtfDwAEgQHAUM6GVwAAAABJRU5ErkJggg==";

describe("normalizeCv", () => {
  it("round-trips an exported CV unchanged", () => {
    const cv = createExampleCv("es");
    expect(parseCvJson(JSON.stringify(cv))).toEqual(cv);
  });

  it("rejects things that are not CVs", () => {
    expect(parseCvJson("not json")).toBeNull();
    expect(normalizeCv(null)).toBeNull();
    expect(normalizeCv([])).toBeNull();
    expect(normalizeCv({ version: 1 })).toBeNull();
    expect(normalizeCv({ version: 99, sections: [] })).toBeNull();
  });

  it("falls back to defaults for unknown settings and drops unknown keys", () => {
    const cv = normalizeCv({
      version: 1,
      settings: { template: "fancy", language: "fr", pageSize: "legal" },
      personal: { fullName: "Ada", evil: "<script>" },
      sections: [],
      extra: true,
    });
    expect(cv?.settings).toEqual(createEmptyCv().settings);
    expect(cv?.personal.fullName).toBe("Ada");
    expect(cv && "evil" in cv.personal).toBe(false);
    expect(cv && "extra" in cv).toBe(false);
  });

  it("accepts only base64 raster photos — never remote URLs or SVG", () => {
    const photoOf = (photo: unknown) => normalizeCv({ version: 1, personal: { photo }, sections: [] })?.personal.photo;

    expect(photoOf(PNG_PIXEL)).toBe(PNG_PIXEL);
    expect(photoOf("https://example.com/me.jpg")).toBeNull();
    expect(photoOf("data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=")).toBeNull();
    expect(photoOf('data:image/png;base64,AAA" onerror="alert(1)')).toBeNull();
  });

  it("drops malformed sections and lets a preset fix the section kind", () => {
    const cv = normalizeCv({
      version: 1,
      sections: [
        { kind: "mystery", title: "?" },
        "not a section",
        { preset: "experience", kind: "text", body: "ignored", entries: [{ title: "Harbor" }] },
        { kind: "items", title: "Custom", items: [{ label: "A", detail: "B" }, 42] },
      ],
    });

    expect(cv?.sections.map((section) => section.kind)).toEqual(["entries", "items"]);
    expect((cv?.sections[0] as EntriesSection).entries[0].title).toBe("Harbor");
    expect(cv?.sections[1].preset).toBeNull();
  });

  it("keeps references private only on a references section, and reads older files", () => {
    const cv = normalizeCv({
      version: 1,
      sections: [
        { preset: "references", items: [], onRequest: true, onRequestNote: "Ask me." },
        { preset: "languages", items: [], onRequest: true },
        { kind: "items", title: "Custom", items: [], onRequest: true },
        // Saved before the option existed: neither key.
        { preset: "references", items: [{ label: "Jordan" }] },
      ],
    });
    const sections = (cv?.sections ?? []) as ItemsSection[];

    expect(sections.map((section) => section.onRequest)).toEqual([true, false, false, false]);
    expect(sections[0].onRequestNote).toBe("Ask me.");
    expect(sections[3].onRequestNote).toBe("");
    expect(sections[3].items[0].label).toBe("Jordan");
  });

  it("regenerates duplicate or unsafe ids so React keys stay unique", () => {
    const cv = normalizeCv({
      version: 1,
      sections: [
        { id: "same", kind: "text", body: "a" },
        { id: "same", kind: "text", body: "b" },
        { id: "<bad id>", kind: "text", body: "c" },
      ],
    });
    const ids = cv?.sections.map((section) => section.id) ?? [];
    expect(new Set(ids).size).toBe(3);
    expect(ids[0]).toBe("same");
    expect(ids[2]).not.toBe("<bad id>");
  });

  it("caps oversized text so a hostile file cannot balloon storage", () => {
    const cv = normalizeCv({ version: 1, personal: { fullName: "x".repeat(10_000) }, sections: [] });
    expect(cv?.personal.fullName.length).toBe(300);
  });

  it("keeps only digits in years and valid months", () => {
    const cv = normalizeCv({
      version: 1,
      sections: [
        {
          kind: "entries",
          entries: [{ start: { year: "20a24", month: 13 }, end: { year: "2026", month: 7 } }],
        },
      ],
    });
    const entry = (cv?.sections[0] as EntriesSection).entries[0];
    expect(entry.start).toEqual({ year: "2024", month: null });
    expect(entry.end).toEqual({ year: "2026", month: 7 });
  });
});

describe("isCvBlank", () => {
  it("is true for a new CV and false once anything is typed", () => {
    const cv = createEmptyCv();
    expect(isCvBlank(cv)).toBe(true);
    expect(isCvBlank({ ...cv, personal: { ...cv.personal, email: "a@example.com" } })).toBe(false);
    expect(isCvBlank(createExampleCv("en"))).toBe(false);
  });
});
