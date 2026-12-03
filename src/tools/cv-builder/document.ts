/**
 * Assembles a template's body and stylesheet into what gets printed (a
 * standalone HTML document) and what the live preview shows (the same CSS
 * and body, plus screen-only sheet geometry).
 *
 * Margins and the browser's print header/footer: browsers print the date,
 * title and URL into the page margin unless the user turns "Headers and
 * footers" off — on a CV that's a giveaway. Where block fragmentation
 * supports `box-decoration-break: clone` (Chromium, Firefox), the @page
 * margin is zero — leaving no room for that header, so the browser drops it
 * — and the margins come from body padding cloned onto every page instead.
 * Elsewhere (Safari, which does not print headers by default) the margins
 * stay on @page.
 */

import type { CvDocument, PageSize } from "./model";
import { getTemplate } from "./templates";
import type { Margins } from "./templates/types";

export const CSS_PX_PER_INCH = 96;

/** Paper sizes. Their names in the picker live in ../messages.ts. */
export const PAGE_SIZES: Record<PageSize, { css: string; widthIn: number; heightIn: number }> = {
  letter: { css: "8.5in 11in", widthIn: 8.5, heightIn: 11 },
  a4: { css: "210mm 297mm", widthIn: 210 / 25.4, heightIn: 297 / 25.4 },
};

export const PAGE_SIZE_ORDER: readonly PageSize[] = ["letter", "a4"];

/** Page geometry in CSS pixels, for laying out and paginating the preview. */
export interface PageGeometry {
  width: number;
  height: number;
  margins: Margins;
}

export interface CvParts {
  title: string;
  language: string;
  css: string;
  body: string;
  geometry: PageGeometry;
}

function marginCss({ top, right, bottom, left }: Margins): string {
  return `${top}in ${right}in ${bottom}in ${left}in`;
}

function pageStyles(pageSize: PageSize, margins: Margins): string {
  const page = PAGE_SIZES[pageSize];
  const margin = marginCss(margins);

  return `
@page { size: ${page.css}; margin: ${margin}; }
html, body { margin: 0; padding: 0; background: #fff; }
body {
  box-sizing: border-box;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
}
@media screen {
  body { width: ${page.widthIn}in; min-height: ${page.heightIn}in; padding: ${margin}; }
}
@supports (box-decoration-break: clone) {
  @page { margin: 0; }
  @media print {
    body { padding: ${margin}; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
  }
}
`;
}

/** "CV - Ada Lovelace". Browsers suggest the document title as the PDF's filename. */
export function buildCvTitle(cv: CvDocument): string {
  const name = cv.personal.fullName.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim();
  return name ? `CV - ${name}` : "CV";
}

/** Lower-case ASCII slug for exported file names: "cv-ada-lovelace". */
export function buildCvSlug(cv: CvDocument): string {
  const slug = buildCvTitle(cv)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "cv";
}

export function buildCvParts(cv: CvDocument): CvParts {
  const template = getTemplate(cv.settings.template);
  const page = PAGE_SIZES[cv.settings.pageSize];
  const toPx = (inches: number) => inches * CSS_PX_PER_INCH;

  return {
    title: buildCvTitle(cv),
    language: cv.settings.language,
    css: pageStyles(cv.settings.pageSize, template.margins) + template.styles,
    body: template.renderBody(cv).value,
    geometry: {
      width: toPx(page.widthIn),
      height: toPx(page.heightIn),
      margins: {
        top: toPx(template.margins.top),
        right: toPx(template.margins.right),
        bottom: toPx(template.margins.bottom),
        left: toPx(template.margins.left),
      },
    },
  };
}

/** The standalone document handed to the browser's print engine. */
export function buildCvDocument(cv: CvDocument): string {
  const parts = buildCvParts(cv);
  const title = parts.title.replace(/[<>&]/g, "");

  return `<!doctype html>
<html lang="${parts.language}">
<head>
<meta charset="utf-8" />
<title>${title}</title>
<style>${parts.css}</style>
</head>
<body>${parts.body}</body>
</html>`;
}
