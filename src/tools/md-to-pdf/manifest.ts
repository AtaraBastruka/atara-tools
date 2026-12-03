import type { ToolManifest } from "@/lib/types";

export const mdToPdfManifest: ToolManifest = {
  slug: "md-to-pdf",
  title: { en: "Markdown to PDF", es: "Markdown a PDF" },
  description: {
    en: "Turn a Markdown file into a PDF with real, selectable text. Choose page size, margins and typeface, then save.",
    es: "Convierte un archivo Markdown en un PDF con texto real y seleccionable. Elige el tamaño de página, los márgenes y la tipografía, y guárdalo.",
  },
  category: "content",
  layout: "wide",
};
