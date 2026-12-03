import type { ToolManifest } from "@/lib/types";

export const cvBuilderManifest: ToolManifest = {
  slug: "cv-builder",
  title: { en: "CV Builder", es: "Creador de CV" },
  description: {
    en: "Write a CV that applicant tracking systems can read. Add, reorder or hide sections, pick a design, and save a PDF with real, selectable text.",
    es: "Escribe un CV que los sistemas de selección de personal (ATS) puedan leer. Agrega, reordena u oculta secciones, elige un diseño y guarda un PDF con texto real y seleccionable.",
  },
  category: "content",
  layout: "wide",
};
