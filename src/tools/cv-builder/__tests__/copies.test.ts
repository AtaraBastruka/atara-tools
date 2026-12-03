import { describe, expect, it } from "vitest";
import {
  aiCopyFileName,
  fullCopyFileName,
  parseCvFile,
  redactForAi,
  restoreRedacted,
  serializeAiCopy,
  serializeCv,
} from "../copies";
import { createExampleCv } from "../example";
import type { CvDocument, ItemsSection, TextSection } from "../model";

const PNG_PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkqPtfDwAEgQHAUM6GVwAAAAABJRU5ErkJggg==";

function exampleWithExtras(): CvDocument {
  const cv = createExampleCv("en", "classic-photo");
  return {
    ...cv,
    personal: { ...cv.personal, headline: "Data analyst", website: "alex.example.com", photo: PNG_PIXEL },
  };
}

const referencesOf = (cv: CvDocument) =>
  cv.sections.find((section) => section.preset === "references") as ItemsSection;

describe("the copy for AI", () => {
  it("leaves out the name, contact details, photo and references, and keeps the rest", () => {
    const cv = exampleWithExtras();
    const redacted = redactForAi(cv);

    expect(redacted.personal).toEqual({
      fullName: "",
      headline: "Data analyst",
      location: "",
      email: "",
      phone: "",
      linkedin: "",
      website: "",
      photo: null,
    });
    expect(referencesOf(redacted)).toMatchObject({ items: [], onRequest: true, onRequestNote: "" });
    // Everything else is the same object, untouched.
    expect(redacted.sections.filter((section) => section.preset !== "references")).toEqual(
      cv.sections.filter((section) => section.preset !== "references"),
    );
    expect(redacted.settings).toBe(cv.settings);
  });

  it("starts with the note for the AI and names its draft, with nothing personal in the text", () => {
    const text = serializeAiCopy(exampleWithExtras(), "draft-1", "Keep the format.");

    expect(Object.keys(JSON.parse(text))).toEqual(["instructions", "aiCopy", "version", "settings", "personal", "sections"]);
    expect(JSON.parse(text).aiCopy).toEqual({ draft: "draft-1" });
    for (const secret of ["Alex", "Rivera", "alex.rivera@example.com", "555 0199", "your-profile", "alex.example.com", "Jordan Avery", "555 0142", "base64"]) {
      expect(text).not.toContain(secret);
    }
    expect(text).toContain("Data analyst");
    expect(text).toContain("Harbor Lane Coffee");
  });

  it("names the file after the CV language, never the person", () => {
    const cv = exampleWithExtras();
    expect(aiCopyFileName(cv)).toBe("cv-for-ai-en.json");
    expect(fullCopyFileName(cv)).toBe("cv-alex-j-rivera.json");
  });
});

describe("restoreRedacted", () => {
  it("puts back the details from the draft and keeps the AI's edits", () => {
    const source = exampleWithExtras();
    const answer = parseCvFile(serializeAiCopy(source, "draft-1", "note"))!.cv;
    const skills = answer.sections.find((section) => section.preset === "skills") as TextSection;
    const edited: CvDocument = {
      ...answer,
      settings: { ...answer.settings, language: "es" },
      personal: { ...answer.personal, fullName: "[Your name]", headline: "Analista de datos" },
      sections: answer.sections.map((section) =>
        section === skills ? { ...skills, body: "- SQL, Python" } : section,
      ),
    };

    const restored = restoreRedacted(edited, source);

    expect(restored.personal).toEqual({ ...source.personal, headline: "Analista de datos" });
    expect(restored.settings.language).toBe("es");
    expect((restored.sections.find((s) => s.preset === "skills") as TextSection).body).toBe("- SQL, Python");
    expect(referencesOf(restored)).toMatchObject({ items: referencesOf(source).items, onRequest: false });
  });

  it("finds the references by kind when the AI changed their id, and leaves them alone if the draft has none", () => {
    const source = exampleWithExtras();
    const answer = redactForAi(source);
    const renumbered = {
      ...answer,
      sections: answer.sections.map((section) =>
        section.preset === "references" ? { ...section, id: "new-id" } : section,
      ),
    };
    expect(referencesOf(restoreRedacted(renumbered, source)).items).toEqual(referencesOf(source).items);

    const withoutReferences = { ...source, sections: source.sections.filter((s) => s.preset !== "references") };
    expect(referencesOf(restoreRedacted(answer, withoutReferences))).toMatchObject({ items: [], onRequest: true });
  });
});

describe("parseCvFile", () => {
  it("tells a complete copy from a copy for AI", () => {
    const cv = createExampleCv("en");
    expect(parseCvFile(serializeCv(cv))).toEqual({ cv, aiCopy: null });
    expect(parseCvFile(serializeAiCopy(cv, "draft-1", "note"))?.aiCopy).toEqual({ draft: "draft-1" });
  });

  it("keeps the AI-copy mark but drops a draft id that isn't safe", () => {
    const text = JSON.stringify({ ...createExampleCv("en"), aiCopy: { draft: "<script>" } });
    expect(parseCvFile(text)?.aiCopy).toEqual({ draft: null });
  });

  it("rejects what isn't a CV", () => {
    expect(parseCvFile("not json")).toBeNull();
    expect(parseCvFile('{"aiCopy": {"draft": "x"}}')).toBeNull();
  });
});
