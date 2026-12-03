import { defineMessages } from "@/i18n/locales";
import type { CropHandle } from "./crop";
import type { CropAspectPresetId, CropShapePresetId } from "./presets";

type ResizeHandle = Exclude<CropHandle, "move">;

export const imageCropMessages = defineMessages({
  en: {
    image: "Image",
    chooseFileLabel: "Choose image file",
    choose: "Choose image",
    chooseAnother: "Choose another image",
    readError: "That file couldn't be read as an image. Try a different one.",
    cropError: "Cropping that image failed. Try again, or use a different file.",
    aspectRatio: "Aspect ratio",
    aspects: {
      free: "Free",
      "1:1": "1:1 (square)",
      "4:3": "4:3",
      "16:9": "16:9",
      "9:16": "9:16",
    } satisfies Record<CropAspectPresetId, string>,
    shape: "Shape",
    shapes: {
      rectangle: "Rectangle",
      "rounded-rectangle": "Rounded rectangle",
      circle: "Circle",
    } satisfies Record<CropShapePresetId, string>,
    imageAlt: "Selected for cropping",
    cropRegion: "Crop region",
    cropKeyboardHint:
      "Drag the frame or its handles. With a keyboard, focus the frame or a handle and use the arrow keys; hold Shift for bigger steps.",
    resizeHandles: {
      nw: "Resize crop from top-left",
      ne: "Resize crop from top-right",
      sw: "Resize crop from bottom-left",
      se: "Resize crop from bottom-right",
      n: "Resize crop from top edge",
      s: "Resize crop from bottom edge",
      e: "Resize crop from right edge",
      w: "Resize crop from left edge",
    } satisfies Record<ResizeHandle, string>,
    preview: "Preview",
    previewHint:
      "This is exactly what downloads — including transparent corners on rounded or circle shapes.",
    previewAlt: "Crop preview",
    previewUpdating: "Updating preview…",
    download: "Download crop",
    downloaded: "Downloaded.",
    empty:
      "Choose an image to start. Drag inside the box to move it, drag corners or edges (in Free mode) to resize, and watch the preview update as you go — pick an aspect ratio or circle shape once your image is loaded.",
    reloadWarning:
      "Reloading the page loses any crop you haven't downloaded yet, with no way to recover it.",
  },
  es: {
    image: "Imagen",
    chooseFileLabel: "Elegir archivo de imagen",
    choose: "Elegir imagen",
    chooseAnother: "Elegir otra imagen",
    readError: "No se pudo leer ese archivo como imagen. Prueba con otro.",
    cropError: "No se pudo recortar esa imagen. Inténtalo de nuevo o usa otro archivo.",
    aspectRatio: "Proporción",
    aspects: {
      free: "Libre",
      "1:1": "1:1 (cuadrado)",
      "4:3": "4:3",
      "16:9": "16:9",
      "9:16": "9:16",
    },
    shape: "Forma",
    shapes: {
      rectangle: "Rectángulo",
      "rounded-rectangle": "Rectángulo redondeado",
      circle: "Círculo",
    },
    imageAlt: "Imagen seleccionada para recortar",
    cropRegion: "Área de recorte",
    cropKeyboardHint:
      "Arrastra el marco o sus controladores. Con el teclado, enfoca el marco o un controlador y usa las flechas; mantén Mayús para pasos más grandes.",
    resizeHandles: {
      nw: "Ajustar el recorte desde la esquina superior izquierda",
      ne: "Ajustar el recorte desde la esquina superior derecha",
      sw: "Ajustar el recorte desde la esquina inferior izquierda",
      se: "Ajustar el recorte desde la esquina inferior derecha",
      n: "Ajustar el recorte desde el borde superior",
      s: "Ajustar el recorte desde el borde inferior",
      e: "Ajustar el recorte desde el borde derecho",
      w: "Ajustar el recorte desde el borde izquierdo",
    },
    preview: "Vista previa",
    previewHint:
      "Esto es exactamente lo que se descarga, incluidas las esquinas transparentes de las formas redondeadas o circulares.",
    previewAlt: "Vista previa del recorte",
    previewUpdating: "Actualizando la vista previa…",
    download: "Descargar recorte",
    downloaded: "Descargado.",
    empty:
      "Elige una imagen para empezar. Arrastra dentro del recuadro para moverlo, arrastra las esquinas o los bordes (en modo Libre) para cambiar su tamaño y mira cómo se actualiza la vista previa. Cuando la imagen esté cargada, elige una proporción o la forma de círculo.",
    reloadWarning:
      "Si recargas la página, perderás cualquier recorte que no hayas descargado, sin forma de recuperarlo.",
  },
});
