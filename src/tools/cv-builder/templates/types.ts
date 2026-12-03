import type { Localized } from "@/i18n/locales";
import type { SafeHtml } from "@/lib/html";
import type { CvDocument, TemplateId } from "../model";

/** Page margins in inches. */
export interface Margins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * A CV design. A template owns its whole body markup and stylesheet, so a
 * future design can lay sections out however it likes (two columns,
 * sidebars…); the current ones share the section renderers in ./shared.ts.
 *
 * To add a design: create a module exporting a CvTemplate, add it to
 * TEMPLATES in ./index.ts, and its id to TemplateId in ../model.ts (and to
 * the list normalize.ts accepts). Nothing else in the editor changes — the
 * design picker, photo field and preview read everything from here.
 */
export interface CvTemplate {
  id: TemplateId;
  /** The design's name in the picker, per editor locale. */
  name: Localized<string>;
  /** One line for the design picker, per editor locale. */
  description: Localized<string>;
  /** Whether this design has a place for a photo. */
  supportsPhoto: boolean;
  margins: Margins;
  /** Template stylesheet. Page size and margins are added by ../document.ts. */
  styles: string;
  renderBody(cv: CvDocument): SafeHtml;
}
