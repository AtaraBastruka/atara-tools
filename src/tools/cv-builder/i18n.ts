/**
 * Words the CV itself prints, per CV language: month abbreviations and
 * "Present". The CV's language is its own setting, separate from the
 * editor's language (the page's locale, see ./messages.ts): someone using
 * the Spanish editor can still write an English CV. A brand-new CV starts
 * in the editor's language (see cvLanguageFor).
 *
 * Month names are spelled out here rather than taken from
 * Intl.DateTimeFormat: ICU versions disagree on abbreviations ("abr" vs
 * "abr.", "sept" vs "sep"), and a CV should read the same on every machine.
 */

import type { Locale } from "@/i18n/locales";
import type { CvLanguage, Entry, YearMonth } from "./model";

export const CV_LANGUAGES: ReadonlyArray<{ id: CvLanguage; label: string }> = [
  { id: "en", label: "English" },
  { id: "es", label: "Español" },
];

const MONTHS: Record<CvLanguage, readonly string[]> = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  es: ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"],
};

const PRESENT: Record<CvLanguage, string> = { en: "Present", es: "Presente" };

/**
 * The CV language matching an editor locale, for a brand-new CV and for
 * dates shown inside the editor. Falls back to English for a locale the CV
 * can't be printed in yet.
 */
export function cvLanguageFor(locale: Locale): CvLanguage {
  return CV_LANGUAGES.find((option) => option.id === locale)?.id ?? "en";
}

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
