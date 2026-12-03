import { defineMessages } from "@/i18n/locales";

export const svgConvertMessages = defineMessages({
  en: {
    chooseFileLabel: "Choose SVG file",
    choose: "Choose SVG",
    chooseAnother: "Choose another SVG",
    readError: "That file couldn't be read as an SVG. Try a different one.",
    convertError: "Converting that SVG failed. Try again, or use a different file.",
    format: "Format",
    scale: "Scale",
    sizes: (sourceWidth: number, sourceHeight: number, width: number, height: number) =>
      `Source ${sourceWidth} × ${sourceHeight} → ${width} × ${height} px`,
    original: "Original",
    originalAlt: "Selected SVG",
    preview: "Preview",
    previewHint: "This is exactly what downloads.",
    previewAlt: "Converted preview",
    previewUpdating: "Updating preview…",
    download: (format: string) => `Download ${format}`,
    downloaded: "Downloaded.",
    empty:
      "Choose an SVG to start. Pick PNG or WebP and a scale, then download — the preview is the exact raster that will be saved.",
    reloadWarning:
      "Reloading the page loses any conversion you haven't downloaded yet, with no way to recover it.",
  },
  es: {
    chooseFileLabel: "Elegir archivo SVG",
    choose: "Elegir SVG",
    chooseAnother: "Elegir otro SVG",
    readError: "No se pudo leer ese archivo como SVG. Prueba con otro.",
    convertError: "No se pudo convertir ese SVG. Inténtalo de nuevo o usa otro archivo.",
    format: "Formato",
    scale: "Escala",
    sizes: (sourceWidth: number, sourceHeight: number, width: number, height: number) =>
      `Original ${sourceWidth} × ${sourceHeight} → ${width} × ${height} px`,
    original: "Original",
    originalAlt: "SVG seleccionado",
    preview: "Vista previa",
    previewHint: "Esto es exactamente lo que se descarga.",
    previewAlt: "Vista previa convertida",
    previewUpdating: "Actualizando la vista previa…",
    download: (format: string) => `Descargar ${format}`,
    downloaded: "Descargado.",
    empty:
      "Elige un SVG para empezar. Escoge PNG o WebP y una escala, y descárgalo: la vista previa es exactamente la imagen que se guardará.",
    reloadWarning:
      "Si recargas la página, perderás cualquier conversión que no hayas descargado, sin forma de recuperarla.",
  },
});
