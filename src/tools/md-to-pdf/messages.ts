import { defineMessages } from "@/i18n/locales";
import type { MarginSize, PageSize, Typeface } from "./document";

export const mdToPdfMessages = defineMessages({
  en: {
    markdown: "Markdown",
    chooseFileLabel: "Choose Markdown file",
    openFile: "Open .md file",
    loadExample: "Load example",
    clear: "Clear",
    placeholder: "# Your document\n\nWrite Markdown here, or open a .md file above.",
    loaded: (fileName: string) => `Loaded ${fileName}`,
    /** Title (and suggested PDF name) when the document has no `# heading` and no file name. */
    untitled: "Document",
    readError: "That file couldn't be read. Try a different one.",
    mathError: "The math fonts couldn't be loaded, so equations may look wrong.",
    printError: "Opening the print dialog failed. Check that pop-ups aren't blocked.",
    preview: "Preview",
    previewEmpty: "Your document appears here as you type.",
    previewTitle: "PDF preview",
    pageSize: "Page size",
    pageSizes: { a4: "A4", letter: "Letter" } satisfies Record<PageSize, string>,
    margins: "Margins",
    marginSizes: { narrow: "Narrow", normal: "Normal", wide: "Wide" } satisfies Record<
      MarginSize,
      string
    >,
    typeface: "Typeface",
    typefaces: { sans: "Sans", serif: "Serif" } satisfies Record<Typeface, string>,
    save: "Save as PDF",
    // The print dialog's own option, which the browser names in its own language.
    printHintBefore: "Opens your browser's print dialog — choose",
    printDestination: "Save as PDF",
    printHintAfter: "as the destination.",
    textNote:
      "Text in the PDF stays real text: selectable, searchable and copyable. Page numbers come from the print dialog's own headers-and-footers option, not from this tool.",
    safetyNote:
      "Inline HTML in the Markdown is shown as text rather than rendered, so a document from an untrusted source can't run scripts here. Reloading the page clears the editor with no way to recover it.",
  },
  es: {
    markdown: "Markdown",
    chooseFileLabel: "Elegir archivo Markdown",
    openFile: "Abrir archivo .md",
    loadExample: "Cargar ejemplo",
    clear: "Borrar",
    placeholder: "# Tu documento\n\nEscribe Markdown aquí o abre un archivo .md arriba.",
    loaded: (fileName: string) => `Cargado: ${fileName}`,
    untitled: "Documento",
    readError: "No se pudo leer ese archivo. Prueba con otro.",
    mathError:
      "No se pudieron cargar las tipografías matemáticas, así que las ecuaciones podrían verse mal.",
    printError:
      "No se pudo abrir el cuadro de impresión. Verifica que las ventanas emergentes no estén bloqueadas.",
    preview: "Vista previa",
    previewEmpty: "Tu documento aparecerá aquí mientras escribes.",
    previewTitle: "Vista previa del PDF",
    pageSize: "Tamaño de página",
    pageSizes: { a4: "A4", letter: "Carta" },
    margins: "Márgenes",
    marginSizes: { narrow: "Estrechos", normal: "Normales", wide: "Anchos" },
    typeface: "Tipografía",
    typefaces: { sans: "Sin serifa", serif: "Con serifa" },
    save: "Guardar como PDF",
    printHintBefore: "Abre el cuadro de impresión del navegador: elige",
    printDestination: "Guardar como PDF",
    printHintAfter: "como destino.",
    textNote:
      "El texto del PDF sigue siendo texto real: se puede seleccionar, buscar y copiar. Los números de página salen de la opción de encabezados y pies de página del cuadro de impresión, no de esta herramienta.",
    safetyNote:
      "El HTML incrustado en el Markdown se muestra como texto en lugar de interpretarse, así que un documento de origen desconocido no puede ejecutar scripts aquí. Si recargas la página, el editor se vacía sin forma de recuperarlo.",
  },
});
