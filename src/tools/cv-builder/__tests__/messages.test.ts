import { describe, expect, it } from "vitest";
import { LOCALES } from "@/i18n/locales";
import { cvMessages } from "../messages";
import { PRESETS, type PresetId, type SectionKind } from "../model";
import { TEMPLATES } from "../templates";

/** Every string in a bundle, with its dotted path, for spotting gaps. */
function strings(value: unknown, path = ""): Array<[string, string]> {
  if (typeof value === "string") return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((each, index) => strings(each, `${path}[${index}]`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, each]) => strings(each, path ? `${path}.${key}` : key));
  }
  return [];
}

/** The bundle's shape: keys and value types, ignoring the words themselves. */
function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, each]) => [key, shape(each)]));
  }
  return typeof value;
}

function presetsOfKind(kind: SectionKind): PresetId[] {
  return (Object.keys(PRESETS) as PresetId[]).filter((id) => PRESETS[id].kind === kind);
}

describe("CV builder messages", () => {
  it.each(LOCALES)("has no empty string in %s", (locale) => {
    const empty = strings(cvMessages[locale]).filter(([, text]) => !text.trim());
    expect(empty).toEqual([]);
  });

  it("has the same keys in every locale", () => {
    for (const locale of LOCALES) {
      expect(shape(cvMessages[locale])).toEqual(shape(cvMessages.en));
    }
  });

  it("names all twelve months for the month picker", () => {
    for (const locale of LOCALES) {
      expect(cvMessages[locale].months).toHaveLength(12);
    }
    expect(cvMessages.es.months[0]).toBe("Enero");
  });

  it("gives every built-in section its own blurb and labels, rather than the generic ones", () => {
    for (const locale of LOCALES) {
      const t = cvMessages[locale];
      expect(Object.keys(t.presetBlurbs).sort()).toEqual(Object.keys(PRESETS).sort());
      for (const id of presetsOfKind("entries")) expect(t.entryLabels).toHaveProperty(id);
      for (const id of presetsOfKind("items")) expect(t.itemLabels).toHaveProperty(id);
      for (const id of presetsOfKind("text")) expect(t.textPlaceholders).toHaveProperty(id);
    }
  });

  it("names every design in every locale", () => {
    for (const template of TEMPLATES) {
      for (const locale of LOCALES) {
        expect(template.name[locale].trim()).not.toBe("");
        expect(template.description[locale].trim()).not.toBe("");
      }
    }
  });

  it("words its messages with arguments naturally in Spanish", () => {
    const t = cvMessages.es;
    expect(t.entry.untitled("institución")).toBe("Institución sin título");
    expect(t.section.count(1, t.entryLabels.education)).toBe("1 institución");
    expect(t.section.count(3, t.entryLabels.education)).toBe("3 instituciones");
    expect(t.entry.monthOf(t.entry.start)).toBe("Mes de inicio");
    expect(t.card.moved("Idiomas", true)).toBe("Idiomas se movió hacia arriba.");
  });

  it("pluralizes 'entry' correctly in English", () => {
    const t = cvMessages.en;
    expect(t.section.count(2, t.entryLabels.custom)).toBe("2 entries");
  });
});
