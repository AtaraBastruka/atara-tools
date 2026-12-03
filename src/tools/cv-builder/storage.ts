/**
 * The CV drafts' persistence: this browser's localStorage only. Disclosed
 * in the editor ("saved in this browser only"), never sent anywhere.
 *
 * Several drafts can live side by side (one per language, or someone
 * else's CV). Each draft's CV sits under its own key, so autosaving one
 * never rewrites the others, and a small index lists them for the Drafts
 * dialog without reading every CV (a photo makes one ~40 KB). A draft
 * emptied with "Start over" is removed, not kept as an empty entry.
 *
 * Keys carry a version so a future change to the document shape can
 * migrate instead of misreading an old draft. Every access is guarded:
 * storage throws in some private-browsing modes and when the quota is full.
 */

import { createId, isCvBlank, type CvDocument, type CvLanguage } from "./model";
import { isSafeId, parseCvJson } from "./normalize";

export const DRAFTS_KEY = "cv-builder:drafts:v1";
/** Where the single draft lived before drafts were added. Moved on first read. */
export const LEGACY_DRAFT_KEY = "cv-builder:draft:v1";

export function draftKey(id: string): string {
  return `${DRAFTS_KEY}:${id}`;
}

/** What the Drafts dialog shows for a draft, kept in the index. */
export interface DraftSummary {
  id: string;
  /** When it was last saved, in milliseconds since the epoch. */
  updatedAt: number;
  fullName: string;
  headline: string;
  language: CvLanguage;
}

interface DraftIndex {
  /** The draft to reopen on the next visit; may have no saved CV yet. */
  activeId: string | null;
  drafts: DraftSummary[];
}

const EMPTY_INDEX: DraftIndex = { activeId: null, drafts: [] };
const MAX_LABEL = 120;

export function summarizeDraft(id: string, cv: CvDocument, updatedAt: number): DraftSummary {
  return {
    id,
    updatedAt,
    fullName: cv.personal.fullName.trim().slice(0, MAX_LABEL),
    headline: cv.personal.headline.trim().slice(0, MAX_LABEL),
    language: cv.settings.language,
  };
}

function readSummary(value: unknown): DraftSummary | null {
  if (typeof value !== "object" || value === null) return null;
  const { id, updatedAt, fullName, headline, language } = value as Record<string, unknown>;
  if (!isSafeId(id) || typeof updatedAt !== "number" || !Number.isFinite(updatedAt)) return null;
  return {
    id,
    updatedAt,
    fullName: typeof fullName === "string" ? fullName.slice(0, MAX_LABEL) : "",
    headline: typeof headline === "string" ? headline.slice(0, MAX_LABEL) : "",
    language: language === "es" ? "es" : "en",
  };
}

function parseIndex(raw: string): DraftIndex {
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return EMPTY_INDEX;
    const { activeId, drafts } = value as Record<string, unknown>;
    const summaries = (Array.isArray(drafts) ? drafts : [])
      .map(readSummary)
      .filter((summary): summary is DraftSummary => summary !== null);
    return { activeId: isSafeId(activeId) ? activeId : null, drafts: summaries };
  } catch {
    return EMPTY_INDEX;
  }
}

function writeIndex(index: DraftIndex) {
  window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(index));
}

/** Moves the pre-drafts single draft into the index, once. Throws if storage does. */
function migrateLegacyDraft(): DraftIndex {
  const legacy = window.localStorage.getItem(LEGACY_DRAFT_KEY);
  if (legacy === null) return EMPTY_INDEX;

  const cv = parseCvJson(legacy);
  let index = EMPTY_INDEX;
  if (cv && !isCvBlank(cv)) {
    const id = createId();
    window.localStorage.setItem(draftKey(id), JSON.stringify(cv));
    index = { activeId: id, drafts: [summarizeDraft(id, cv, Date.now())] };
    writeIndex(index);
  }
  // Only once the draft is safely in its new place.
  window.localStorage.removeItem(LEGACY_DRAFT_KEY);
  return index;
}

function readIndex(): DraftIndex {
  try {
    const raw = window.localStorage.getItem(DRAFTS_KEY);
    return raw === null ? migrateLegacyDraft() : parseIndex(raw);
  } catch {
    return EMPTY_INDEX;
  }
}

function newestFirst(drafts: DraftSummary[]): DraftSummary[] {
  return drafts.toSorted((a, b) => b.updatedAt - a.updatedAt);
}

/** Saved drafts, most recently edited first. */
export function listDrafts(): DraftSummary[] {
  return newestFirst(readIndex().drafts);
}

export function loadDraft(id: string): CvDocument | null {
  try {
    const raw = window.localStorage.getItem(draftKey(id));
    return raw ? parseCvJson(raw) : null;
  } catch {
    return null;
  }
}

/**
 * The draft to open on arrival: the one open last time, else the most
 * recently edited, else a new id with nothing saved yet (cv: null).
 */
export function openInitialDraft(): { id: string; cv: CvDocument | null } {
  const index = readIndex();
  const id = index.activeId ?? newestFirst(index.drafts)[0]?.id ?? createId();
  return { id, cv: loadDraft(id) };
}

/** Saves one draft; an empty CV removes it. False if the browser refused (quota, privacy mode). */
export function saveDraft(id: string, cv: CvDocument): boolean {
  try {
    const index = readIndex();
    const others = index.drafts.filter((draft) => draft.id !== id);
    if (isCvBlank(cv)) {
      window.localStorage.removeItem(draftKey(id));
      writeIndex({ ...index, drafts: others });
    } else {
      window.localStorage.setItem(draftKey(id), JSON.stringify(cv));
      writeIndex({ ...index, drafts: [summarizeDraft(id, cv, Date.now()), ...others] });
    }
    return true;
  } catch {
    return false;
  }
}

/** Remembers which draft to reopen on the next visit. */
export function setActiveDraft(id: string) {
  try {
    writeIndex({ ...readIndex(), activeId: id });
  } catch {
    // Not worth a warning: the next visit opens the most recent draft instead.
  }
}

export function deleteDraft(id: string): boolean {
  try {
    const index = readIndex();
    window.localStorage.removeItem(draftKey(id));
    writeIndex({
      activeId: index.activeId === id ? null : index.activeId,
      drafts: index.drafts.filter((draft) => draft.id !== id),
    });
    return true;
  } catch {
    return false;
  }
}
