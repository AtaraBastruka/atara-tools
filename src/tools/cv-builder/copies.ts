/**
 * The two files "Save copy" writes, and reading them back.
 *
 * - The complete copy is the draft exactly as it is, to open here later.
 * - The copy for AI is for pasting into an AI chat to review, improve or
 *   translate the CV. It leaves out what identifies the person (name,
 *   contact details, photo) and their references' names and contacts, and
 *   starts with a note telling the AI to keep the format so its answer can
 *   be opened here again. It also names the draft it came from, by a random
 *   id with nothing personal in it, so opening the AI's answer can fill
 *   those details back in from that draft.
 *
 * Only what this module removes is removed. Anything typed inside a
 * section, such as a profile that mentions the person's name, goes as
 * written, and the Save copy dialog says so.
 */

import { buildCvSlug } from "./document";
import { EMPTY_PERSONAL, type CvDocument, type ItemsSection, type Section } from "./model";
import { isSafeId, normalizeCv } from "./normalize";

/** Top-level key that marks a copy for AI, and names the draft it came from. */
export const AI_COPY_KEY = "aiCopy";

export function serializeCv(cv: CvDocument): string {
  return `${JSON.stringify(cv, null, 2)}\n`;
}

export function fullCopyFileName(cv: CvDocument): string {
  return `${buildCvSlug(cv)}.json`;
}

/** Never built from the name: an AI chat shows the file name to the AI. */
export function aiCopyFileName(cv: CvDocument): string {
  return `cv-for-ai-${cv.settings.language}.json`;
}

function isReferences(section: Section): boolean {
  return section.kind === "items" && section.preset === "references";
}

/**
 * The CV without the details that identify the person. The headline stays:
 * it is the role they want, which the AI needs. References keep their
 * place and title but lose every name and contact, and print as "available
 * upon request" if the AI's version is used as is.
 */
export function redactForAi(cv: CvDocument): CvDocument {
  return {
    ...cv,
    personal: { ...EMPTY_PERSONAL, headline: cv.personal.headline },
    sections: cv.sections.map((section) =>
      section.kind === "items" && isReferences(section)
        ? { ...section, items: [], onRequest: true, onRequestNote: "" }
        : section,
    ),
  };
}

/** The copy for AI as JSON text, with `instructions` first so the AI reads it first. */
export function serializeAiCopy(cv: CvDocument, draftId: string, instructions: string): string {
  const { version, settings, personal, sections } = redactForAi(cv);
  const file = { instructions, [AI_COPY_KEY]: { draft: draftId }, version, settings, personal, sections };
  return `${JSON.stringify(file, null, 2)}\n`;
}

/**
 * Puts back what `redactForAi` took out, from `source`, the draft the
 * copy was made from. Everything else comes from `imported`, the AI's
 * version, including the headline, which the AI may have reworded or
 * translated.
 */
export function restoreRedacted(imported: CvDocument, source: CvDocument): CvDocument {
  const { fullName, location, email, phone, linkedin, website, photo } = source.personal;
  const sourceReferences = source.sections.filter(
    (section): section is ItemsSection => section.kind === "items" && isReferences(section),
  );

  return {
    ...imported,
    personal: { ...imported.personal, fullName, location, email, phone, linkedin, website, photo },
    sections: imported.sections.map((section) => {
      if (section.kind !== "items" || !isReferences(section)) return section;
      // The same section if the AI kept its id, else the draft's only references section.
      const match = sourceReferences.find((candidate) => candidate.id === section.id) ?? sourceReferences[0];
      return match
        ? { ...section, items: match.items, onRequest: match.onRequest, onRequestNote: match.onRequestNote }
        : section;
    }),
  };
}

export interface CvFile {
  cv: CvDocument;
  /**
   * Set when the file is a copy for AI. `draft` is the id of the draft it
   * was made from, or null when the marker lost it.
   */
  aiCopy: { draft: string | null } | null;
}

/** Reads either kind of copy, or returns null for anything that isn't a CV. */
export function parseCvFile(source: string): CvFile | null {
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch {
    return null;
  }
  const cv = normalizeCv(value);
  if (!cv) return null;

  // normalizeCv accepted it, so it is a plain object.
  const marker = (value as Record<string, unknown>)[AI_COPY_KEY];
  if (typeof marker !== "object" || marker === null || Array.isArray(marker)) return { cv, aiCopy: null };
  const draft = (marker as Record<string, unknown>).draft;
  return { cv, aiCopy: { draft: isSafeId(draft) ? draft : null } };
}
