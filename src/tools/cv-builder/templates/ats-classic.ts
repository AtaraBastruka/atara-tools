/**
 * ATS Classic — the default design. A single column with a centred name
 * between two navy rules, a contact row with small icons, letter-spaced
 * section headings over a dark rule, and italic bullet points.
 *
 * No photo, by design: applicant tracking systems ignore images, and many
 * recruiters (US, UK, Canada) prefer CVs without one.
 */

import { html } from "@/lib/html";
import type { CvDocument } from "../model";
import { BREAK_STYLES, contactItems, renderContact, renderSections } from "./shared";
import type { CvTemplate } from "./types";

// Tahoma is the reference design's face. It ships with Windows and macOS;
// Verdana is its wider sibling and DejaVu Sans their look-alike on Linux.
// No webfonts: a print job lays out with local faces, and a font that loads
// late would change every measurement.
const FONT = 'Tahoma, Verdana, "DejaVu Sans", Geneva, sans-serif';

export const ACCENT = "#1f3864";
const RULE = "#404040";

/**
 * Styles shared with templates derived from this one. Sizes and spacing
 * are measured from a reference Word CV (11pt body, 24pt name, 12pt
 * headings) so a CV made here reads like the ones recruiters already see.
 *
 * Letter-spacing is limited to the short uppercase headings: on body text
 * it makes PDF text extraction split words ("pyt hon"), which is exactly
 * what an applicant tracking system reads.
 */
export const CLASSIC_SECTION_STYLES = `
body {
  font-family: ${FONT};
  font-size: 11pt;
  line-height: 1.21;
  color: #111;
}
a { color: inherit; text-decoration: none; }
ul { margin: 0; padding: 0; list-style: none; }

.cv-name {
  font-size: 24pt;
  font-weight: 700;
  line-height: 1.2;
  margin: 0;
}
.cv-headline { font-size: 12pt; margin: 2pt 0 0; color: #333; }
.cv-rule { border-top: 1.25pt solid ${ACCENT}; }

.cv-contact { display: flex; align-items: center; gap: 7pt; min-width: 0; }
.cv-contact > :last-child { overflow-wrap: anywhere; }
.cv-icon { width: 12.5pt; height: 12.5pt; flex-shrink: 0; color: #1a1a1a; }

.cv-section { margin-top: 15pt; }
.cv-section-title {
  font-size: 12pt;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin: 0 0 8pt;
  padding-bottom: 0.5pt;
  border-bottom: 2pt solid ${RULE};
}

.cv-entry + .cv-entry { margin-top: 9pt; }
.cv-entry--detailed + .cv-entry { margin-top: 18pt; }
.cv-row { display: flex; justify-content: space-between; align-items: baseline; gap: 14pt; }
.cv-row > :last-child { text-align: right; flex-shrink: 0; max-width: 45%; }
.cv-row > :first-child { flex: 1 1 auto; min-width: 0; text-align: left; max-width: none; }
.cv-entry-title, .cv-entry-location { font-weight: 700; }
.cv-entry-dates { font-style: italic; }

/* Bullets are drawn rather than list markers so their position is exact. */
.cv-rich li { position: relative; }
.cv-rich li::before { content: "•"; position: absolute; left: -17pt; font-style: normal; }
.cv-rich p { margin: 0; }
.cv-rich p + p, .cv-rich ul + p, .cv-rich p + ul { margin-top: 4pt; }
.cv-rich strong { font-weight: 700; }
.cv-rich a { text-decoration: underline; text-decoration-thickness: 0.5pt; }

.cv-details { margin-top: 6.5pt; font-style: italic; }
.cv-details ul { padding: 0 0.55in 0 0.7in; }
/* Emphasis inside already-italic text flips back to upright, as in print. */
.cv-details em { font-style: normal; }
.cv-text ul { padding: 0 0.25in 0 0.45in; }
.cv-text li + li { margin-top: 2.5pt; }

.cv-item + .cv-item { margin-top: 4pt; }
.cv-item-label { font-weight: 700; }
.cv-item-detail { margin-top: 1pt; }
${BREAK_STYLES}
`;

const HEADER_STYLES = `
.cv-header { text-align: center; }
.cv-header .cv-name { margin-bottom: 6pt; }
.cv-header .cv-headline { margin: -2pt 0 5pt; }
.cv-contacts {
  display: grid;
  grid-template-columns: repeat(var(--cv-contact-columns, 3), auto);
  justify-content: space-around;
  column-gap: 16pt;
  row-gap: 6.5pt;
  padding: 9pt 14pt 8pt;
  font-size: 10pt;
  text-align: left;
}
.cv-header + .cv-section { margin-top: 12pt; }
`;

function renderHeader(cv: CvDocument) {
  const { personal } = cv;
  const contacts = contactItems(personal);
  // Up to three contacts per row; fewer contacts get fewer, wider columns.
  const columns = Math.max(1, Math.min(3, contacts.length));

  return html`<header class="cv-header cv-unit">${
    personal.fullName.trim() ? html`<h1 class="cv-name">${personal.fullName.trim()}</h1>` : ""
  }${personal.headline.trim() ? html`<p class="cv-headline">${personal.headline.trim()}</p>` : ""}<div class="cv-rule"></div>${
    contacts.length
      ? html`<ul class="cv-contacts" style="--cv-contact-columns: ${columns}">${contacts.map(renderContact)}</ul><div class="cv-rule"></div>`
      : ""
  }</header>`;
}

export const atsClassicTemplate: CvTemplate = {
  id: "ats-classic",
  name: { en: "ATS Classic", es: "Clásico ATS" },
  description: {
    en: "One clean column with no photo — the safest choice for applicant tracking systems.",
    es: "Una sola columna limpia, sin foto: la opción más segura para los sistemas de selección de personal (ATS).",
  },
  supportsPhoto: false,
  margins: { top: 0.4, right: 0.45, bottom: 0.45, left: 0.45 },
  styles: CLASSIC_SECTION_STYLES + HEADER_STYLES,
  renderBody: (cv) => html`${renderHeader(cv)}${renderSections(cv)}`,
};
