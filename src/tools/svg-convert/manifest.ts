import type { ToolManifest } from "@/lib/types";

export const svgConvertManifest: ToolManifest = {
  slug: "svg-convert",
  title: { en: "SVG Convert", es: "Convertir SVG" },
  description: {
    en: "Turn a local SVG into a PNG or WebP at 1×, 2×, 4× or 8× and download the result.",
    es: "Convierte un SVG de tu dispositivo en PNG o WebP a 1×, 2×, 4× u 8× y descarga el resultado.",
  },
  category: "image",
};
