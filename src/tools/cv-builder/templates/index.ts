import type { TemplateId } from "../model";
import { atsClassicTemplate } from "./ats-classic";
import { classicPhotoTemplate } from "./classic-photo";
import type { CvTemplate } from "./types";

/** Every design the picker offers, in display order. */
export const TEMPLATES: readonly CvTemplate[] = [atsClassicTemplate, classicPhotoTemplate];

export function getTemplate(id: TemplateId): CvTemplate {
  return TEMPLATES.find((template) => template.id === id) ?? atsClassicTemplate;
}

export type { CvTemplate } from "./types";
