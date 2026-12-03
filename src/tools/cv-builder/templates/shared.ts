/**
 * Building blocks every CV template shares: contact links, section bodies
 * for each section kind, and the page-break rules that go with them.
 *
 * Markup is built with the auto-escaping `html` tag (src/lib/html.ts), so
 * nothing a user typed can become markup. The class names are the contract
 * with the preview's page-break estimate (../preview-pages.ts):
 *
 * - `cv-unit`  — a block that must not split across pages.
 * - `cv-keep`  — a block that must stay on the same page as the next one
 *                (section titles, and job headings that have bullets).
 * - `cv-rich li`, `cv-rich p` — lines of rich text, also unsplittable.
 *
 * ATS notes: one column, real text in document order, standard section
 * headings, no tables for layout, and icons are decorative SVG with no text
 * — so a parser reads exactly what a person reads.
 */

import { html, sanitizeUrl, trustedHtml, type SafeHtml } from "@/lib/html";
import { formatDateRange } from "../i18n";
import {
  isEntryBlank,
  isItemBlank,
  isSectionBlank,
  printsOnRequest,
  resolveOnRequestNote,
  resolveSectionTitle,
  type CvDocument,
  type CvLanguage,
  type EntriesSection,
  type Entry,
  type ItemsSection,
  type PersonalInfo,
  type Section,
  type TextSection,
} from "../model";
import { renderLines, renderRichText, withScheme } from "../richtext";

export type ContactKind = "location" | "email" | "phone" | "linkedin" | "website";

export interface ContactItem {
  kind: ContactKind;
  text: string;
  href: string | null;
}

// Decorative, so aria-hidden; 24-unit grid, drawn for this tool.
const ICON_PATHS: Record<ContactKind, string> = {
  location:
    '<path d="M12 2.5a7 7 0 0 0-7 7c0 5.1 7 12 7 12s7-6.9 7-12a7 7 0 0 0-7-7Zm0 9.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2Z"/>',
  email:
    '<path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" d="M3.5 6h17v12h-17z"/><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
  phone:
    '<path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.1.37 2.3.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1L6.6 10.8Z"/>',
  linkedin:
    '<rect x="2.5" y="2.5" width="19" height="19" rx="2.5"/><path fill="#fff" d="M7.2 10h2.5v7.5H7.2zm1.25-4a1.45 1.45 0 1 1 0 2.9 1.45 1.45 0 0 1 0-2.9ZM11.3 10h2.4v1.05c.38-.68 1.27-1.25 2.5-1.25 2.1 0 2.8 1.33 2.8 3.4v4.3h-2.5v-3.8c0-.95-.2-1.75-1.25-1.75-1.07 0-1.45.8-1.45 1.75v3.8h-2.5z"/>',
  website:
    '<g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3Z"/></g>',
};

export function contactIcon(kind: ContactKind): SafeHtml {
  return trustedHtml(
    `<svg class="cv-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICON_PATHS[kind]}</svg>`,
  );
}

const CONTACT_ORDER: readonly ContactKind[] = ["location", "email", "phone", "linkedin", "website"];

function contactHref(kind: ContactKind, value: string): string | null {
  switch (kind) {
    case "location":
      return null;
    case "email":
      return /^[^\s@]+@[^\s@]+$/.test(value) ? `mailto:${value}` : null;
    case "phone": {
      const dialable = value.replace(/[^\d+]/g, "");
      return dialable.length >= 6 ? `tel:${dialable}` : null;
    }
    case "linkedin":
    case "website":
      return sanitizeUrl(withScheme(value));
  }
}

/** Non-empty contact details in print order, each with a safe link target. */
export function contactItems(personal: PersonalInfo): ContactItem[] {
  return CONTACT_ORDER.flatMap((kind) => {
    const text = personal[kind].trim();
    return text ? [{ kind, text, href: contactHref(kind, text) }] : [];
  });
}

export function renderContact(item: ContactItem): SafeHtml {
  const label = item.href ? html`<a href="${item.href}">${item.text}</a>` : html`<span>${item.text}</span>`;
  return html`<li class="cv-contact">${contactIcon(item.kind)}${label}</li>`;
}

// ---------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------

function renderEntry(entry: Entry, section: EntriesSection, language: CvLanguage): SafeHtml {
  const { fields } = section;
  const left: SafeHtml[] = [];
  const right: SafeHtml[] = [];

  if (entry.title.trim()) left.push(html`<span class="cv-entry-title">${entry.title.trim()}</span>`);
  if (fields.subtitle && entry.subtitle.trim()) {
    left.push(html`<span class="cv-entry-subtitle">${entry.subtitle.trim()}</span>`);
  }
  if (fields.location && entry.location.trim()) {
    right.push(html`<span class="cv-entry-location">${entry.location.trim()}</span>`);
  }
  const dates = fields.dates ? formatDateRange(entry, language) : "";
  if (dates) right.push(html`<span class="cv-entry-dates">${dates}</span>`);

  // Left column carries title then subtitle; right column carries location
  // then dates. Pairing them row by row reproduces the classic layout, and
  // when a field is missing the rest move up instead of leaving a gap.
  const rowCount = Math.max(left.length, right.length);
  const rows = Array.from(
    { length: rowCount },
    (_, index) => html`<div class="cv-row">${left[index] ?? html`<span></span>`}${right[index] ?? ""}</div>`,
  );

  const details = fields.details ? renderRichText(entry.details) : null;
  const headClass = details ? "cv-entry-head cv-unit cv-keep" : "cv-entry-head cv-unit";

  const entryClass = details ? "cv-entry cv-entry--detailed" : "cv-entry";
  return html`<div class="${entryClass}">${rowCount ? html`<div class="${headClass}">${rows}</div>` : ""}${
    details ? html`<div class="cv-details cv-rich">${details}</div>` : ""
  }</div>`;
}

function renderEntriesBody(section: EntriesSection, language: CvLanguage): SafeHtml {
  return html`${section.entries
    .filter((entry) => !isEntryBlank(entry))
    .map((entry) => renderEntry(entry, section, language))}`;
}

function renderTextBody(section: TextSection): SafeHtml {
  const body = renderRichText(section.body);
  return body ? html`<div class="cv-text cv-rich">${body}</div>` : html``;
}

function renderItemsBody(section: ItemsSection, language: CvLanguage): SafeHtml {
  // Private references print only the note; names and contacts stay out of
  // the document entirely, not merely hidden with CSS.
  if (printsOnRequest(section)) {
    return html`<div class="cv-text cv-rich"><p class="cv-on-request">${resolveOnRequestNote(section, language)}</p></div>`;
  }
  return html`<div class="cv-items">${section.items
    .filter((item) => !isItemBlank(item))
    .map((item) => {
      const detail = renderLines(item.detail);
      return html`<div class="cv-item cv-unit">${
        item.label.trim() ? html`<div class="cv-item-label">${item.label.trim()}</div>` : ""
      }${detail ? html`<div class="cv-item-detail">${detail}</div>` : ""}</div>`;
    })}</div>`;
}

function renderSectionBody(section: Section, language: CvLanguage): SafeHtml {
  switch (section.kind) {
    case "entries":
      return renderEntriesBody(section, language);
    case "text":
      return renderTextBody(section);
    case "items":
      return renderItemsBody(section, language);
  }
}

/** Sections that will actually print: visible and with some content. */
export function printableSections(cv: CvDocument): Section[] {
  return cv.sections.filter((section) => !section.hidden && !isSectionBlank(section));
}

export function renderSections(cv: CvDocument): SafeHtml {
  const { language } = cv.settings;
  return html`${printableSections(cv).map(
    (section) =>
      html`<section class="cv-section cv-section--${section.kind}"><h2 class="cv-section-title cv-unit cv-keep">${resolveSectionTitle(
        section,
        language,
      )}</h2>${renderSectionBody(section, language)}</section>`,
  )}`;
}

/**
 * Page-break behaviour shared by every template. Mirrors the class
 * contract above, so the printed PDF and the preview's page estimate apply
 * the same rules.
 */
export const BREAK_STYLES = `
.cv-unit, .cv-rich li, .cv-rich p { break-inside: avoid; page-break-inside: avoid; }
.cv-keep { break-after: avoid; page-break-after: avoid; }
`;
