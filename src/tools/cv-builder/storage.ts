/**
 * The CV draft's persistence: this browser's localStorage only. Disclosed
 * in the editor ("saved in this browser only"), and cleared when the CV is
 * emptied with "Start over". Never sent anywhere.
 *
 * The key carries a version so a future change to the document shape can
 * migrate instead of misreading an old draft. Every access is guarded:
 * storage throws in some private-browsing modes and when the quota is full.
 */

import { isCvBlank, type CvDocument } from "./model";
import { parseCvJson } from "./normalize";

export const DRAFT_KEY = "cv-builder:draft:v1";

export function loadDraft(): CvDocument | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    return raw ? parseCvJson(raw) : null;
  } catch {
    return null;
  }
}

/** Returns false if the browser refused the write (quota, privacy mode). */
export function saveDraft(cv: CvDocument): boolean {
  try {
    if (isCvBlank(cv)) {
      window.localStorage.removeItem(DRAFT_KEY);
    } else {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(cv));
    }
    return true;
  } catch {
    return false;
  }
}

export function serializeCv(cv: CvDocument): string {
  return `${JSON.stringify(cv, null, 2)}\n`;
}

/** Saves a text file through a temporary object URL. */
export function downloadTextFile(fileName: string, contents: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Revoking synchronously can cancel the download in some browsers.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
