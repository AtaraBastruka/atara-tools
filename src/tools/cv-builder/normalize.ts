/**
 * Turns untrusted JSON (an imported .json file, or a draft read back from
 * localStorage) into a well-formed CvDocument, or null if it isn't a CV.
 *
 * Defensive on purpose: an imported file may come from someone else or
 * from an older version of this tool. Unknown keys are dropped, wrong types
 * fall back to defaults, strings and lists are capped so a hostile file
 * cannot balloon localStorage, and the photo is accepted only as a base64
 * raster data URL — never a remote URL (that would make the browser fetch
 * it) and never SVG (which can carry script).
 */

import {
  CV_VERSION,
  createId,
  DEFAULT_SETTINGS,
  EMPTY_PERSONAL,
  PRESETS,
  type CvDocument,
  type CvLanguage,
  type Entry,
  type EntryFields,
  type Item,
  type PageSize,
  type PersonalInfo,
  type PresetId,
  type Section,
  type TemplateId,
  type YearMonth,
} from "./model";

const MAX_SHORT_TEXT = 300;
const MAX_LONG_TEXT = 20_000;
const MAX_SECTIONS = 40;
const MAX_CHILDREN = 60;
/** ~1.5 MB of base64; the editor itself writes ~40 KB thumbnails. */
const MAX_PHOTO_LENGTH = 2_000_000;
const PHOTO_PATTERN = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;

const LANGUAGES: readonly CvLanguage[] = ["en", "es"];
const PAGE_SIZES: readonly PageSize[] = ["letter", "a4"];
const TEMPLATE_IDS: readonly TemplateId[] = ["ats-classic", "classic-photo"];

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, max = MAX_SHORT_TEXT): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function list(value: unknown, max = MAX_CHILDREN): unknown[] {
  return Array.isArray(value) ? value.slice(0, max) : [];
}

/** An id that is safe to keep: short, and only letters, digits, `_` and `-`. */
export function isSafeId(value: unknown): value is string {
  return typeof value === "string" && /^[\w-]{1,64}$/.test(value);
}

/** Keeps ids unique within one document; regenerates missing or clashing ones. */
function makeIdTaker() {
  const seen = new Set<string>();
  return (value: unknown): string => {
    const candidate = isSafeId(value) ? value : createId();
    const id = seen.has(candidate) ? createId() : candidate;
    seen.add(id);
    return id;
  };
}

function normalizeYearMonth(value: unknown): YearMonth {
  if (!isRecord(value)) return { year: "", month: null };
  const year = text(value.year, 32).replace(/\D/g, "").slice(0, 4);
  const month =
    typeof value.month === "number" && Number.isInteger(value.month) && value.month >= 1 && value.month <= 12
      ? value.month
      : null;
  return { year, month };
}

function normalizeFields(value: unknown): EntryFields {
  const source = isRecord(value) ? value : {};
  const flag = (key: keyof EntryFields) => (typeof source[key] === "boolean" ? (source[key] as boolean) : true);
  return {
    subtitle: flag("subtitle"),
    location: flag("location"),
    dates: flag("dates"),
    details: flag("details"),
  };
}

function normalizeEntry(value: unknown, takeId: (value: unknown) => string): Entry | null {
  if (!isRecord(value)) return null;
  return {
    id: takeId(value.id),
    title: text(value.title),
    subtitle: text(value.subtitle),
    location: text(value.location),
    start: normalizeYearMonth(value.start),
    end: normalizeYearMonth(value.end),
    current: value.current === true,
    details: text(value.details, MAX_LONG_TEXT),
  };
}

function normalizeItem(value: unknown, takeId: (value: unknown) => string): Item | null {
  if (!isRecord(value)) return null;
  return { id: takeId(value.id), label: text(value.label), detail: text(value.detail, MAX_LONG_TEXT) };
}

function normalizeSection(value: unknown, takeId: (value: unknown) => string): Section | null {
  if (!isRecord(value)) return null;

  const presetId =
    typeof value.preset === "string" && Object.hasOwn(PRESETS, value.preset)
      ? (value.preset as PresetId)
      : null;
  // A preset fixes the kind; a mismatched kind in the file is ignored.
  const kind = presetId ? PRESETS[presetId].kind : value.kind;
  const base = {
    id: takeId(value.id),
    preset: presetId,
    title: text(value.title),
    hidden: value.hidden === true,
  };

  switch (kind) {
    case "entries":
      return {
        ...base,
        kind,
        fields: normalizeFields(value.fields),
        entries: list(value.entries)
          .map((entry) => normalizeEntry(entry, takeId))
          .filter((entry): entry is Entry => entry !== null),
      };
    case "text":
      return { ...base, kind, body: text(value.body, MAX_LONG_TEXT) };
    case "items":
      return {
        ...base,
        kind,
        items: list(value.items)
          .map((item) => normalizeItem(item, takeId))
          .filter((item): item is Item => item !== null),
        // Files saved before this option existed have neither key.
        onRequest: presetId === "references" && value.onRequest === true,
        onRequestNote: text(value.onRequestNote),
      };
    default:
      return null;
  }
}

function normalizePhoto(value: unknown): string | null {
  return typeof value === "string" && value.length <= MAX_PHOTO_LENGTH && PHOTO_PATTERN.test(value)
    ? value
    : null;
}

function normalizePersonal(value: unknown): PersonalInfo {
  const source = isRecord(value) ? value : {};
  return {
    ...EMPTY_PERSONAL,
    fullName: text(source.fullName),
    headline: text(source.headline),
    location: text(source.location),
    email: text(source.email),
    phone: text(source.phone),
    linkedin: text(source.linkedin),
    website: text(source.website),
    photo: normalizePhoto(source.photo),
  };
}

export function normalizeCv(value: unknown): CvDocument | null {
  if (!isRecord(value) || value.version !== CV_VERSION || !Array.isArray(value.sections)) {
    return null;
  }

  const settings = isRecord(value.settings) ? value.settings : {};
  const takeId = makeIdTaker();

  return {
    version: CV_VERSION,
    settings: {
      template: oneOf(settings.template, TEMPLATE_IDS, DEFAULT_SETTINGS.template),
      language: oneOf(settings.language, LANGUAGES, DEFAULT_SETTINGS.language),
      pageSize: oneOf(settings.pageSize, PAGE_SIZES, DEFAULT_SETTINGS.pageSize),
    },
    personal: normalizePersonal(value.personal),
    sections: list(value.sections, MAX_SECTIONS)
      .map((section) => normalizeSection(section, takeId))
      .filter((section): section is Section => section !== null),
  };
}

/** Parses a JSON string straight to a CV, or null for anything else. */
export function parseCvJson(source: string): CvDocument | null {
  try {
    return normalizeCv(JSON.parse(source));
  } catch {
    return null;
  }
}
