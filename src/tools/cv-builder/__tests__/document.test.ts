import { describe, expect, it } from "vitest";
import { buildCvDocument, buildCvParts, buildCvSlug, buildCvTitle } from "../document";
import { createExampleCv } from "../example";
import { formatDateRange } from "../i18n";
import {
  createEmptyCv,
  createPresetSection,
  isSectionBlank,
  type CvDocument,
  type EntriesSection,
  type ItemsSection,
  type TextSection,
} from "../model";
import { squareCrop } from "../photo";

const PNG_PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkqPtfDwAEgQHAUM6GVwAAAABJRU5ErkJggg==";

function cvWith(patch: Partial<CvDocument["personal"]>, sections = createEmptyCv().sections): CvDocument {
  const cv = createEmptyCv();
  return { ...cv, personal: { ...cv.personal, ...patch }, sections };
}

describe("buildCvDocument", () => {
  it("prints the example's name, section titles and bullets", () => {
    const doc = buildCvDocument(createExampleCv("en"));
    expect(doc).toContain('<html lang="en">');
    expect(doc).toContain("<title>CV - Alex J. Rivera</title>");
    expect(doc).toContain('<h1 class="cv-name">Alex J. Rivera</h1>');
    expect(doc).toContain("Professional experience");
    expect(doc).toContain("<li>Managed stock and supplies for <strong>4 stores</strong>");
  });

  it("uses the CV language for default titles, months and 'Present'", () => {
    const doc = buildCvDocument(createExampleCv("es"));
    expect(doc).toContain('<html lang="es">');
    expect(doc).toContain("Experiencia profesional");
    expect(doc).toContain("Ago 2025 – Presente");
    expect(doc).toContain("Mar 2017 – Dic 2019");
  });

  it("escapes everything the user typed", () => {
    const doc = buildCvDocument(cvWith({ fullName: '<script>alert("x")</script>', location: "A & B" }));
    expect(doc).not.toContain("<script>");
    expect(doc).toContain("&lt;script&gt;");
    expect(doc).toContain("A &amp; B");
  });

  it("links contacts safely and drops a javascript: profile link", () => {
    const doc = buildCvDocument(
      cvWith({
        email: "ada@example.com",
        phone: "+1 (555) 010-0199",
        website: "example.com/ada",
        linkedin: "javascript:alert(1)",
      }),
    );
    expect(doc).toContain('href="mailto:ada@example.com"');
    expect(doc).toContain('href="tel:+15550100199"');
    expect(doc).toContain('href="https://example.com/ada"');
    expect(doc).not.toContain('href="javascript:');
  });

  it("leaves out hidden and empty sections, and keeps the user's order", () => {
    const cv = createExampleCv("en");
    const [experience, education, ...rest] = cv.sections;
    const reordered = { ...cv, sections: [education, { ...experience, hidden: true }, ...rest, createPresetSection("awards")] };
    const doc = buildCvDocument(reordered);

    expect(doc).not.toContain("Professional experience");
    expect(doc).not.toContain(">Awards<");
    expect(doc.indexOf("Education")).toBeLessThan(doc.indexOf("Certifications"));
  });

  it("prints a renamed section under its new title", () => {
    const cv = createExampleCv("en");
    const skills = cv.sections.find((section) => section.preset === "skills") as TextSection;
    const renamed = { ...cv, sections: cv.sections.map((s) => (s === skills ? { ...skills, title: "Toolbox" } : s)) };
    expect(buildCvDocument(renamed)).toContain(">Toolbox</h2>");
  });

  it("omits switched-off entry fields", () => {
    const cv = createExampleCv("en");
    const experience = cv.sections[0] as EntriesSection;
    const trimmed = {
      ...cv,
      sections: [{ ...experience, fields: { subtitle: false, location: false, dates: false, details: false } }],
    };
    const doc = buildCvDocument(trimmed);
    expect(doc).toContain("Harbor Lane Coffee | Operations");
    expect(doc).not.toContain("Warehouse Lead");
    expect(doc).not.toContain("Springfield</span>");
    expect(doc).not.toContain("Apr 2023");
    expect(doc).not.toContain("Managed stock");
  });

  it("only shows the photo in a design that has room for one", () => {
    const withPhoto = (template: CvDocument["settings"]["template"]) => {
      const cv = cvWith({ fullName: "Ada", photo: PNG_PIXEL });
      return buildCvDocument({ ...cv, settings: { ...cv.settings, template } });
    };
    expect(withPhoto("ats-classic")).not.toContain("<img");
    expect(withPhoto("classic-photo")).toContain(`<img class="cv-photo" src="${PNG_PIXEL}"`);
  });

  it("sets the paper size and suppresses the browser's print header where it can", () => {
    const cv = createExampleCv("en");
    expect(buildCvDocument(cv)).toContain("size: 8.5in 11in");
    const a4 = buildCvDocument({ ...cv, settings: { ...cv.settings, pageSize: "a4" } });
    expect(a4).toContain("size: 210mm 297mm");
    expect(a4).toMatch(/@supports \(box-decoration-break: clone\) \{\s*@page \{ margin: 0; \}/);
  });

  it("prints private references as a note, with no names or contacts in the document", () => {
    const privately = (cv: CvDocument, onRequestNote = ""): CvDocument => ({
      ...cv,
      sections: cv.sections.map((section) =>
        section.preset === "references" ? { ...(section as ItemsSection), onRequest: true, onRequestNote } : section,
      ),
    });

    const en = buildCvParts(privately(createExampleCv("en"))).body;
    expect(en).toContain(">References</h2>");
    expect(en).toContain('<p class="cv-on-request">Available upon request.</p>');
    expect(en).not.toContain("Jordan Avery");
    expect(en).not.toContain("555 0142");

    const es = buildCvParts(privately(createExampleCv("es"))).body;
    expect(es).toContain("Disponibles a solicitud.");
    expect(es).not.toContain("Andrea Solís");

    const custom = buildCvParts(privately(createExampleCv("en"), "References & portfolio on request")).body;
    expect(custom).toContain("References &amp; portfolio on request");
  });

  it("prints a private references section even before any reference is filled in", () => {
    const references = { ...(createPresetSection("references") as ItemsSection), onRequest: true };
    expect(isSectionBlank(references)).toBe(false);
    expect(buildCvParts(cvWith({ fullName: "Ada" }, [references])).body).toContain("Available upon request.");
  });

  it("keeps a job's heading with its bullets but lets plain entries stand alone", () => {
    const doc = buildCvParts(createExampleCv("en")).body;
    expect(doc).toContain('class="cv-entry-head cv-unit cv-keep"');
    expect(doc).toContain('class="cv-entry-head cv-unit"');
    expect(doc).toContain('class="cv-section-title cv-unit cv-keep"');
  });
});

describe("titles and file names", () => {
  it("builds a print title and an ASCII slug from the name", () => {
    const cv = cvWith({ fullName: "Mariana  Castillo / Núñez" });
    expect(buildCvTitle(cv)).toBe("CV - Mariana Castillo Núñez");
    expect(buildCvSlug(cv)).toBe("cv-mariana-castillo-nunez");
    expect(buildCvSlug(createEmptyCv())).toBe("cv");
  });
});

describe("formatDateRange", () => {
  const range = (start: string, startMonth: number | null, end: string, endMonth: number | null, current = false) =>
    formatDateRange({ start: { year: start, month: startMonth }, end: { year: end, month: endMonth }, current }, "en");

  it("formats full, partial and ongoing ranges", () => {
    expect(range("2024", 4, "2026", 7)).toBe("Apr 2024 – Jul 2026");
    expect(range("2024", 4, "", null, true)).toBe("Apr 2024 – Present");
    expect(range("", null, "2025", null)).toBe("2025");
    expect(range("2019", null, "2019", null)).toBe("2019");
  });

  it("ignores a year that is still being typed", () => {
    expect(range("20", null, "", null)).toBe("");
  });
});

describe("squareCrop", () => {
  it("centres landscape photos and keeps the top of portrait ones", () => {
    expect(squareCrop(400, 200)).toEqual({ side: 200, x: 100, y: 0 });
    expect(squareCrop(200, 400)).toEqual({ side: 200, x: 0, y: 40 });
  });
});
