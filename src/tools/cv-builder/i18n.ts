/**
 * Words the CV itself prints, per CV language. The editor UI is English
 * like the rest of the catalog; only the document follows the CV language.
 *
 * Month names are spelled out here rather than taken from
 * Intl.DateTimeFormat: ICU versions disagree on abbreviations ("abr" vs
 * "abr.", "sept" vs "sep"), and a CV should read the same on every machine.
 */

import type { CvLanguage, Entry, YearMonth } from "./model";

export const CV_LANGUAGES: ReadonlyArray<{ id: CvLanguage; label: string }> = [
  { id: "en", label: "English" },
  { id: "es", label: "Español" },
];

const MONTHS: Record<CvLanguage, readonly string[]> = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  es: ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"],
};

/** Full month names for the editor's month picker (English UI). */
export const MONTH_OPTIONS: ReadonlyArray<{ value: number; label: string }> = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
].map((label, index) => ({ value: index + 1, label }));

const PRESENT: Record<CvLanguage, string> = { en: "Present", es: "Presente" };

export function isCompleteYear(year: string): boolean {
  return /^\d{4}$/.test(year);
}

/** "Apr 2024", "2024", or "" while the year is incomplete. */
export function formatYearMonth(value: YearMonth, language: CvLanguage): string {
  if (!isCompleteYear(value.year)) return "";
  return value.month ? `${MONTHS[language][value.month - 1]} ${value.year}` : value.year;
}

/**
 * "Apr 2024 – Jul 2026", "Aug 2026 – Present", or a single date when only
 * one end is known (a graduation year alone is common).
 */
export function formatDateRange(
  entry: Pick<Entry, "start" | "end" | "current">,
  language: CvLanguage,
): string {
  const start = formatYearMonth(entry.start, language);
  const end = entry.current ? PRESENT[language] : formatYearMonth(entry.end, language);

  if (start && end) return start === end ? start : `${start} – ${end}`;
  return start || end;
}
