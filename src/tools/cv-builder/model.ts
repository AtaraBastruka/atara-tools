/**
 * The CV document model. Plain, serialisable data only — it is what gets
 * autosaved to localStorage and what "Export" writes to a .json file — so
 * nothing here may hold functions, class instances or Dates.
 *
 * A CV is personal details plus an ordered list of sections. A section is
 * one of three kinds, and every template knows how to lay out each kind:
 *
 * - "entries": repeatable dated records (jobs, schools, projects). Which
 *   optional fields show (subtitle, location, dates, details) is chosen per
 *   section, so a custom section can be as bare as a list of titles.
 * - "text": one free-text body — paragraphs and/or bullets (profile,
 *   skills, certifications).
 * - "items": short name + detail pairs (languages, references). References
 *   can instead print a note such as "Available upon request.", for people
 *   who'd rather not share their referees' details up front.
 *
 * Built-in sections carry a `preset` so their title can follow the CV's
 * language until the user renames them; custom sections have `preset: null`
 * and a title the user typed.
 */

export type CvLanguage = "en" | "es";
export type PageSize = "letter" | "a4";
export type TemplateId = "ats-classic" | "classic-photo";
export type SectionKind = "entries" | "text" | "items";

export interface YearMonth {
  /** Four-digit year, kept as typed so a half-typed "20" survives. */
  year: string;
  /** 1–12, or null when only the year is known. */
  month: number | null;
}

export interface EntryFields {
  subtitle: boolean;
  location: boolean;
  dates: boolean;
  details: boolean;
}

export interface Entry {
  id: string;
  title: string;
  subtitle: string;
  location: string;
  start: YearMonth;
  end: YearMonth;
  /** Still in progress — the end date renders as "Present". */
  current: boolean;
  /** Markdown-lite: `- ` lines become bullets, **bold**, *italic*, links. */
  details: string;
}

export interface Item {
  id: string;
  label: string;
  /** One or more lines, rendered under the label. */
  detail: string;
}

export type PresetId =
  | "summary"
  | "experience"
  | "education"
  | "projects"
  | "volunteering"
  | "certifications"
  | "skills"
  | "awards"
  | "languages"
  | "references"
  | "interests";

interface SectionBase {
  id: string;
  preset: PresetId | null;
  /** Empty means "use the preset's title in the CV's language". */
  title: string;
  /** Hidden sections stay in the editor but are left out of the PDF. */
  hidden: boolean;
}

export interface EntriesSection extends SectionBase {
  kind: "entries";
  fields: EntryFields;
  entries: Entry[];
}

export interface TextSection extends SectionBase {
  kind: "text";
  body: string;
}

export interface ItemsSection extends SectionBase {
  kind: "items";
  items: Item[];
  /**
   * References only (see `canPrintOnRequest`): print a short note such as
   * "Available upon request." instead of the items. The items stay in the
   * draft, so unticking the option prints them again.
   */
  onRequest: boolean;
  /** Empty means "use ON_REQUEST_NOTES in the CV's language". */
  onRequestNote: string;
}

export type Section = EntriesSection | TextSection | ItemsSection;

export interface PersonalInfo {
  fullName: string;
  /** Optional target role under the name — useful ATS keywords. */
  headline: string;
  location: string;
  email: string;
  phone: string;
  linkedin: string;
  website: string;
  /** Square JPEG data URL, downscaled locally. Never uploaded. */
  photo: string | null;
}

export interface CvSettings {
  template: TemplateId;
  language: CvLanguage;
  pageSize: PageSize;
}

export const CV_VERSION = 1;

export interface CvDocument {
  version: typeof CV_VERSION;
  settings: CvSettings;
  personal: PersonalInfo;
  sections: Section[];
}

// ---------------------------------------------------------------------------
// Presets
// ---------------------------------------------------------------------------

interface PresetCommon {
  id: PresetId;
  /** Printed in the CV, so per CV language. Editor strings live in ./messages.ts. */
  titles: Record<CvLanguage, string>;
}

export type Preset =
  | (PresetCommon & { kind: "entries"; fields: EntryFields })
  | (PresetCommon & { kind: "text" })
  | (PresetCommon & { kind: "items" });

const ALL_FIELDS: EntryFields = { subtitle: true, location: true, dates: true, details: true };

export const PRESETS: Record<PresetId, Preset> = {
  summary: {
    id: "summary",
    kind: "text",
    titles: { en: "Profile", es: "Perfil profesional" },
  },
  experience: {
    id: "experience",
    kind: "entries",
    titles: { en: "Professional experience", es: "Experiencia profesional" },
    fields: ALL_FIELDS,
  },
  education: {
    id: "education",
    kind: "entries",
    titles: { en: "Education", es: "Formación" },
    fields: { subtitle: true, location: true, dates: true, details: false },
  },
  projects: {
    id: "projects",
    kind: "entries",
    titles: { en: "Projects", es: "Proyectos" },
    fields: { subtitle: true, location: false, dates: true, details: true },
  },
  volunteering: {
    id: "volunteering",
    kind: "entries",
    titles: { en: "Volunteering", es: "Voluntariado" },
    fields: ALL_FIELDS,
  },
  certifications: {
    id: "certifications",
    kind: "text",
    titles: { en: "Certifications", es: "Certificaciones" },
  },
  skills: {
    id: "skills",
    kind: "text",
    titles: { en: "Skills", es: "Habilidades" },
  },
  awards: {
    id: "awards",
    kind: "text",
    titles: { en: "Awards", es: "Reconocimientos" },
  },
  languages: {
    id: "languages",
    kind: "items",
    titles: { en: "Languages", es: "Idiomas" },
  },
  references: {
    id: "references",
    kind: "items",
    titles: { en: "References", es: "Referencias" },
  },
  interests: {
    id: "interests",
    kind: "text",
    titles: { en: "Interests", es: "Intereses" },
  },
};

/** Order the "Add section" dialog lists presets in. */
export const PRESET_ORDER: readonly PresetId[] = [
  "summary",
  "experience",
  "education",
  "projects",
  "volunteering",
  "certifications",
  "skills",
  "awards",
  "languages",
  "references",
  "interests",
];

const UNTITLED: Record<CvLanguage, string> = { en: "Section", es: "Sección" };

/** The title that actually prints: the user's, else the preset's, else a fallback. */
export function resolveSectionTitle(section: Section, language: CvLanguage): string {
  const typed = section.title.trim();
  if (typed) return typed;
  return section.preset ? PRESETS[section.preset].titles[language] : UNTITLED[language];
}

/** Printed under the heading of a references section kept private. */
export const ON_REQUEST_NOTES: Record<CvLanguage, string> = {
  en: "Available upon request.",
  es: "Disponibles a solicitud.",
};

/** Only references can be swapped for an "available upon request" note. */
export function canPrintOnRequest(section: ItemsSection): boolean {
  return section.preset === "references";
}

/** True when the section prints its on-request note instead of its items. */
export function printsOnRequest(section: ItemsSection): boolean {
  return canPrintOnRequest(section) && section.onRequest;
}

/** The note that actually prints: the user's, else the default in the CV language. */
export function resolveOnRequestNote(section: ItemsSection, language: CvLanguage): string {
  return section.onRequestNote.trim() || ON_REQUEST_NOTES[language];
}

// ---------------------------------------------------------------------------
// Factories
// ---------------------------------------------------------------------------

export function createId(): string {
  // randomUUID needs a secure context; localhost and https both are, but a
  // plain-http LAN preview is not, so fall back rather than throw.
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function emptyYearMonth(): YearMonth {
  return { year: "", month: null };
}

export function createEntry(): Entry {
  return {
    id: createId(),
    title: "",
    subtitle: "",
    location: "",
    start: emptyYearMonth(),
    end: emptyYearMonth(),
    current: false,
    details: "",
  };
}

export function createItem(): Item {
  return { id: createId(), label: "", detail: "" };
}

export function createPresetSection(presetId: PresetId): Section {
  const preset = PRESETS[presetId];
  const base = { id: createId(), preset: presetId, title: "", hidden: false };

  switch (preset.kind) {
    case "entries":
      return { ...base, kind: "entries", fields: { ...preset.fields }, entries: [createEntry()] };
    case "text":
      return { ...base, kind: "text", body: "" };
    case "items":
      return { ...base, kind: "items", items: [createItem()], onRequest: false, onRequestNote: "" };
  }
}

export function createCustomSection(
  kind: SectionKind,
  title: string,
  fields: EntryFields = ALL_FIELDS,
): Section {
  const base = { id: createId(), preset: null, title: title.trim(), hidden: false };

  switch (kind) {
    case "entries":
      return { ...base, kind: "entries", fields: { ...fields }, entries: [createEntry()] };
    case "text":
      return { ...base, kind: "text", body: "" };
    case "items":
      return { ...base, kind: "items", items: [createItem()], onRequest: false, onRequestNote: "" };
  }
}

export const DEFAULT_SECTIONS: readonly PresetId[] = [
  "summary",
  "experience",
  "education",
  "skills",
  "languages",
];

export const EMPTY_PERSONAL: PersonalInfo = {
  fullName: "",
  headline: "",
  location: "",
  email: "",
  phone: "",
  linkedin: "",
  website: "",
  photo: null,
};

export const DEFAULT_SETTINGS: CvSettings = {
  template: "ats-classic",
  language: "en",
  pageSize: "letter",
};

export function createEmptyCv(settings: Partial<CvSettings> = {}): CvDocument {
  return {
    version: CV_VERSION,
    settings: { ...DEFAULT_SETTINGS, ...settings },
    personal: { ...EMPTY_PERSONAL },
    sections: DEFAULT_SECTIONS.map(createPresetSection),
  };
}

// ---------------------------------------------------------------------------
// Emptiness
// ---------------------------------------------------------------------------

const isBlankText = (value: string) => value.trim().length === 0;

export function isEntryBlank(entry: Entry): boolean {
  return (
    isBlankText(entry.title) &&
    isBlankText(entry.subtitle) &&
    isBlankText(entry.location) &&
    isBlankText(entry.details) &&
    isBlankText(entry.start.year) &&
    isBlankText(entry.end.year)
  );
}

export function isItemBlank(item: Item): boolean {
  return isBlankText(item.label) && isBlankText(item.detail);
}

export function isSectionBlank(section: Section): boolean {
  switch (section.kind) {
    case "entries":
      return section.entries.every(isEntryBlank);
    case "text":
      return isBlankText(section.body);
    case "items":
      // The on-request note always has text, so the section always prints.
      return !printsOnRequest(section) && section.items.every(isItemBlank);
  }
}

/** True when there is nothing worth printing — drives the empty state. */
export function isCvBlank(cv: CvDocument): boolean {
  const { photo, ...text } = cv.personal;
  return (
    photo === null &&
    Object.values(text).every(isBlankText) &&
    cv.sections.every(isSectionBlank)
  );
}
