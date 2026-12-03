/**
 * Classic with photo — ATS Classic's typography and sections under a
 * left-aligned header with a round photo. Still one column of real text,
 * so it parses the same; the photo is simply ignored by a tracking system.
 * Without a photo it degrades to a left-aligned header.
 */

import { html, sanitizeUrl } from "@/lib/html";
import type { CvDocument } from "../model";
import { ACCENT, CLASSIC_SECTION_STYLES } from "./ats-classic";
import { contactItems, renderContact, renderSections } from "./shared";
import type { CvTemplate } from "./types";

const HEADER_STYLES = `
.cv-header { display: flex; align-items: center; gap: 18pt; padding-bottom: 10pt; border-bottom: 1.25pt solid ${ACCENT}; }
.cv-photo {
  width: 1.05in;
  height: 1.05in;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  border: 1.5pt solid ${ACCENT};
}
.cv-header-text { flex: 1; min-width: 0; }
.cv-header .cv-name { font-size: 22pt; }
.cv-contacts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, auto));
  justify-content: start;
  column-gap: 20pt;
  row-gap: 4pt;
  margin-top: 8pt;
  font-size: 10pt;
}
.cv-header + .cv-section { margin-top: 12pt; }
`;

function renderHeader(cv: CvDocument) {
  const { personal } = cv;
  const contacts = contactItems(personal);
  // Only our own downscaled raster data URLs ever reach here (normalize.ts
  // enforces it on import); sanitizeUrl is the belt to that pair of braces.
  const photo = personal.photo ? sanitizeUrl(personal.photo, true) : null;

  return html`<header class="cv-header cv-unit">${
    photo ? html`<img class="cv-photo" src="${photo}" alt="">` : ""
  }<div class="cv-header-text">${
    personal.fullName.trim() ? html`<h1 class="cv-name">${personal.fullName.trim()}</h1>` : ""
  }${personal.headline.trim() ? html`<p class="cv-headline">${personal.headline.trim()}</p>` : ""}${
    contacts.length ? html`<ul class="cv-contacts">${contacts.map(renderContact)}</ul>` : ""
  }</div></header>`;
}

export const classicPhotoTemplate: CvTemplate = {
  id: "classic-photo",
  name: { en: "Classic with photo", es: "Clásico con foto" },
  description: {
    en: "The classic layout with a round photo beside your name.",
    es: "El diseño clásico con una foto redonda junto a tu nombre.",
  },
  supportsPhoto: true,
  margins: { top: 0.45, right: 0.45, bottom: 0.45, left: 0.45 },
  styles: CLASSIC_SECTION_STYLES + HEADER_STYLES,
  renderBody: (cv) => html`${renderHeader(cv)}${renderSections(cv)}`,
};
