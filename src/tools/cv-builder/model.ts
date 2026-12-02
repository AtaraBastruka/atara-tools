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
 * - "items": short name + detail pairs (languages, references).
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
  titles: Record<CvLanguage, string>;
  /** One line shown in the "Add section" dialog. */
  blurb: string;
}

export interface EntryLabels {
  title: string;
  subtitle: string;
  current: string;
  /** Singular noun for the "Add …" button. */
  noun: string;
}

export interface ItemLabels {
  label: string;
  detail: string;
  noun: string;
}

export type Preset =
  | (PresetCommon & { kind: "entries"; fields: EntryFields; labels: EntryLabels })
  | (PresetCommon & { kind: "text"; placeholder: string })
  | (PresetCommon & { kind: "items"; labels: ItemLabels });

const ALL_FIELDS: EntryFields = { subtitle: true, location: true, dates: true, details: true };

export const PRESETS: Record<PresetId, Preset> = {
  summary: {
    id: "summary",
    kind: "text",
    titles: { en: "Profile", es: "Perfil profesional" },
    blurb: "A short paragraph about who you are and what you're after.",
    placeholder:
      "Two or three sentences: your experience, strengths, and the kind of role you want.",
  },
  experience: {
    id: "experience",
    kind: "entries",
    titles: { en: "Professional experience", es: "Experiencia profesional" },
    blurb: "Jobs, with dates and what you did in each.",
    fields: ALL_FIELDS,
    labels: { title: "Company", subtitle: "Role", current: "I work here now", noun: "job" },
  },
  education: {
    id: "education",
    kind: "entries",
    titles: { en: "Education", es: "Formación" },
    blurb: "Schools, degrees and programs.",
    fields: { subtitle: true, location: true, dates: true, details: false },
    labels: { title: "School", subtitle: "Degree or program", current: "Still studying", noun: "school" },
  },
  projects: {
    id: "projects",
    kind: "entries",
    titles: { en: "Projects", es: "Proyectos" },
    blurb: "Things you built or led, with a short description.",
    fields: { subtitle: true, location: false, dates: true, details: true },
    labels: { title: "Project", subtitle: "Your role or tools used", current: "Ongoing", noun: "project" },
  },
  volunteering: {
    id: "volunteering",
    kind: "entries",
    titles: { en: "Volunteering", es: "Voluntariado" },
    blurb: "Unpaid work, community roles and events you helped run.",
    fields: ALL_FIELDS,
    labels: { title: "Organization", subtitle: "Role", current: "Ongoing", noun: "role" },
  },
  certifications: {
    id: "certifications",
    kind: "text",
    titles: { en: "Certifications", es: "Certificaciones" },
    blurb: "Courses, certificates and licenses, one per line.",
    placeholder: "- Food Handler Certificate — City Health Department (05/2024)\n- Excel for Business, online course (2023)",
  },
  skills: {
    id: "skills",
    kind: "text",
    titles: { en: "Skills", es: "Habilidades" },
    blurb: "What you're good at, one group per line.",
    placeholder: "- Teamwork, problem solving, punctuality\n- Excel, Word, PowerPoint",
  },
  awards: {
    id: "awards",
    kind: "text",
    titles: { en: "Awards", es: "Reconocimientos" },
    blurb: "Prizes, honors and recognitions.",
    placeholder: "- Employee of the Month — March 2025",
  },
  languages: {
    id: "languages",
    kind: "items",
    titles: { en: "Languages", es: "Idiomas" },
    blurb: "Languages you speak and how well.",
    labels: { label: "Language", detail: "Level", noun: "language" },
  },
  references: {
    id: "references",
    kind: "items",
    titles: { en: "References", es: "Referencias" },
    blurb: "People who can vouch for you, with their contact details.",
    labels: { label: "Name and company", detail: "Role and contact, one per line", noun: "reference" },
  },
  interests: {
    id: "interests",
    kind: "text",
    titles: { en: "Interests", es: "Intereses" },
    blurb: "Hobbies and interests, if they help tell your story.",
    placeholder: "Cycling, photography, community radio.",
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

/** Labels for custom sections, which have no preset to borrow them from. */
export const CUSTOM_ENTRY_LABELS: EntryLabels = {
  title: "Title",
  subtitle: "Subtitle",
  current: "Ongoing",
  noun: "entry",
};

export const CUSTOM_ITEM_LABELS: ItemLabels = {
  label: "Name",
  detail: "Details",
  noun: "item",
};

export const CUSTOM_TEXT_PLACEHOLDER = "- One point per line\n- Or write a paragraph";

export function entryLabels(section: EntriesSection): EntryLabels {
  const preset = section.preset ? PRESETS[section.preset] : null;
  return preset?.kind === "entries" ? preset.labels : CUSTOM_ENTRY_LABELS;
}

export function itemLabels(section: ItemsSection): ItemLabels {
  const preset = section.preset ? PRESETS[section.preset] : null;
  return preset?.kind === "items" ? preset.labels : CUSTOM_ITEM_LABELS;
}

export function textPlaceholder(section: TextSection): string {
  const preset = section.preset ? PRESETS[section.preset] : null;
  return preset?.kind === "text" ? preset.placeholder : CUSTOM_TEXT_PLACEHOLDER;
}

const UNTITLED: Record<CvLanguage, string> = { en: "Section", es: "Sección" };

/** The title that actually prints: the user's, else the preset's, else a fallback. */
export function resolveSectionTitle(section: Section, language: CvLanguage): string {
  const typed = section.title.trim();
  if (typed) return typed;
  return section.preset ? PRESETS[section.preset].titles[language] : UNTITLED[language];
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
      return { ...base, kind: "items", items: [createItem()] };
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
      return { ...base, kind: "items", items: [createItem()] };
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
      return section.items.every(isItemBlank);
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
