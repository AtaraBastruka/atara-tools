import { defineMessages } from "@/i18n/locales";

/**
 * Words the generator itself puts *into* the signature (the HTML and the
 * PNG), as opposed to what the person typed. They follow the page's
 * locale, so a signature built on the Spanish page reads "TELÉFONO", not
 * "PHONE". Kept apart from the UI strings below because these travel with
 * the exported signature to whoever receives the email.
 *
 * Contact captions are short on purpose: they sit above values in a
 * 136px column. "Correo" rather than "Correo electrónico" for that reason.
 */
export const signatureWords = defineMessages({
  en: {
    phone: "Phone",
    email: "Email",
    address: "Address",
    /** Alt text for the logo image when no company name is set. */
    logoAlt: "Logo",
  },
  es: {
    phone: "Teléfono",
    email: "Correo",
    address: "Dirección",
    logoAlt: "Logotipo",
  },
});

/** Everything the Email Signature tool's own interface says. */
export const messages = defineMessages({
  en: {
    preview: "Preview",
    blankPreview: "Your signature appears here as you fill in the form.",
    loadExample: "Load example",
    clearAll: "Clear all fields",

    pasteLegend: "Paste into your mail client",
    copySignature: "Copy signature",
    copyHtml: "Copy HTML code",
    downloadLegend: "Download as an image — these settings change the file, not the preview",
    downloadPng: "Download PNG",
    pngScaleWidth: (width: number) => `${width}px wide`,
    pngScale: "PNG scale",
    transparentEdges: "Transparent edges",
    exportSize: (scale: number, exportWidth: number, displayWidth: number) =>
      `${scale}× exports at ${exportWidth}px wide. Set it to display at ${displayWidth}px in your mail client: shown any smaller, the text shrinks with it.`,
    cornersTransparent: "The corners outside the rounded card stay transparent.",
    cornersFilled: "The corners outside the rounded card are filled.",
    bareTransparent: "No background box, so the PNG is transparent.",

    signatureCopied: "Signature copied — paste it into your mail client's signature editor.",
    signatureCopyFailed: "Copying failed. Use “Copy HTML code” and paste it manually.",
    htmlCopied: "HTML code copied.",
    htmlCopyFailed: "Copying failed — your browser blocked clipboard access.",
    fileReadFailed: "That file couldn't be read. Try a different image.",
    dropLogo: "Drop to use as the logo",
    logoLoadFailed:
      "The logo couldn't be loaded for the PNG. A hosted logo needs to allow cross-origin requests — upload the file instead.",
    pngDownloaded: (scale: number) => `PNG downloaded at ${scale}×.`,
    pngFailed: "Rendering the PNG failed. Try uploading the logo instead of linking it.",

    backdrop: "Backdrop",
    boxedLabel: "Coloured box",
    boxedHint: "A rounded card in your background colour.",
    bareLabel: "No background box",
    bareHint: "Type and rule only, on the email's own background.",
    backgroundColor: "Background colour",
    accentColor: "Accent colour",
    colorPicker: (label: string) => `${label} picker`,
    notHex: "Not a hex colour — using the previous value.",
    sitsOn: "Sits on",
    // Lowercase on purpose: the radio labels are capitalised in CSS.
    surfaceLight: "light",
    surfaceDark: "dark",
    sitsOnHint:
      "Never painted. It only tells the tool whether to use dark or light text for the email body behind your signature.",
    derivedNote:
      "Everything else — text, field labels, the divider glow and chip fills — is derived from these, so the signature stays readable whichever colours you pick.",

    fullName: "Full name",
    role: "Role",
    roleHint: "Rendered in uppercase, in the accent colour.",
    phone: "Phone",
    email: "Email",
    optional: "Optional.",
    address: "Address",
    addressHint: "One line per row.",
    links: "Links",
    linksHint: "One per line. Each becomes a chip.",
    company: "Company",
    companyHint: "Used as the mark when no logo is set.",
    tagline: "Tagline",
    taglineHint: "Rendered in uppercase under the logo.",

    logoFile: "Logo file",
    chooseLogoFile: "Choose logo file",
    chooseLogo: "Choose logo",
    changeLogo: "Change logo",
    removeLogo: "Remove",
    logoFileHint: "Required for the PNG export.",
    logoUrl: "Hosted logo URL",
    logoUrlHint: "Optional but recommended for the HTML export — see the note below.",
    logoWidth: (width: number) => `Logo width — ${width}px`,
    logoWidened: (width: number) =>
      `The signature has widened to ${width}px to fit the logo. The text stays the same size.`,
    logoWidensPast: (width: number) =>
      `Past ${width}px the signature widens to fit the logo. The text stays the same size.`,

    clientsHeading: "What actually survives in each client",
    // Each `…Before`/`…After` pair wraps a <code> snippet the UI renders
    // between them, which stays the same in every language.
    htmlNoteBefore:
      "The HTML export uses tables and inline styles, which is as close to universal as email gets. Outlook on Windows renders through Word: it ignores ",
    htmlNoteAfter:
      ", so the card and the chips come out square there. Everywhere else — Gmail, Apple Mail, Outlook for Mac and web — the rounded look holds.",
    pngNote:
      "The PNG is pixel-identical everywhere and adds the decorative glow the HTML can't carry, but nothing inside it is clickable and clients that block images by default will show a blank box instead of your signature. Use it when the look matters more than the links.",
    inlineLogoBefore: "Your logo is embedded in the HTML as a ",
    inlineLogoAfter:
      " URL. Gmail strips those, so recipients there will see a broken image. Host the logo somewhere public and paste its URL above to fix that — the PNG export is unaffected either way.",
    reloadWarning: "Reloading the page clears the form with no way to recover it.",
  },
  es: {
    preview: "Vista previa",
    blankPreview: "Tu firma aparecerá aquí a medida que completes el formulario.",
    loadExample: "Cargar ejemplo",
    clearAll: "Borrar todos los campos",

    pasteLegend: "Pegar en tu cliente de correo",
    copySignature: "Copiar firma",
    copyHtml: "Copiar código HTML",
    downloadLegend: "Descargar como imagen: estas opciones cambian el archivo, no la vista previa",
    downloadPng: "Descargar PNG",
    pngScaleWidth: (width: number) => `${width} px de ancho`,
    pngScale: "Escala del PNG",
    transparentEdges: "Bordes transparentes",
    exportSize: (scale: number, exportWidth: number, displayWidth: number) =>
      `Con ${scale}× se exporta a ${exportWidth} px de ancho. En tu cliente de correo, muéstrala a ${displayWidth} px: si se ve más pequeña, el texto se achica con ella.`,
    cornersTransparent: "Las esquinas fuera de la tarjeta redondeada quedan transparentes.",
    cornersFilled: "Las esquinas fuera de la tarjeta redondeada se rellenan.",
    bareTransparent: "Sin recuadro de fondo, el PNG es transparente.",

    signatureCopied: "Firma copiada. Pégala en el editor de firmas de tu cliente de correo.",
    signatureCopyFailed: "No se pudo copiar. Usa “Copiar código HTML” y pégalo a mano.",
    htmlCopied: "Código HTML copiado.",
    htmlCopyFailed: "No se pudo copiar: tu navegador bloqueó el acceso al portapapeles.",
    fileReadFailed: "No se pudo leer ese archivo. Intenta con otra imagen.",
    dropLogo: "Suelta para usarla como logotipo",
    logoLoadFailed:
      "No se pudo cargar el logotipo para el PNG. Un logotipo alojado en otro sitio debe permitir solicitudes de origen cruzado (CORS); elige el archivo desde tu dispositivo.",
    pngDownloaded: (scale: number) => `PNG descargado a ${scale}×.`,
    pngFailed:
      "No se pudo generar el PNG. Intenta elegir el archivo del logotipo en lugar de usar un enlace.",

    backdrop: "Fondo de la firma",
    boxedLabel: "Recuadro de color",
    boxedHint: "Una tarjeta redondeada con tu color de fondo.",
    bareLabel: "Sin recuadro de fondo",
    bareHint: "Solo texto y separador, sobre el fondo del propio correo.",
    backgroundColor: "Color de fondo",
    accentColor: "Color de acento",
    colorPicker: (label: string) => `Selector de ${label.toLowerCase()}`,
    notHex: "No es un color hexadecimal; se usa el valor anterior.",
    sitsOn: "Sobre un fondo",
    surfaceLight: "claro",
    surfaceDark: "oscuro",
    sitsOnHint:
      "No se pinta. Solo le indica a la herramienta si debe usar texto oscuro o claro según el fondo del correo detrás de tu firma.",
    derivedNote:
      "Todo lo demás —el texto, los títulos de cada dato, el brillo del separador y el relleno de los enlaces— se deriva de estos dos colores, así que la firma se lee bien con cualquier combinación que elijas.",

    fullName: "Nombre completo",
    role: "Cargo",
    roleHint: "Se muestra en mayúsculas, con el color de acento.",
    phone: "Teléfono",
    email: "Correo electrónico",
    optional: "Opcional.",
    address: "Dirección",
    addressHint: "Escribe cada línea en un renglón.",
    links: "Enlaces",
    linksHint: "Uno por línea. Cada uno aparece como una etiqueta.",
    company: "Empresa",
    companyHint: "Se usa como marca cuando no hay logotipo.",
    tagline: "Eslogan",
    taglineHint: "Se muestra en mayúsculas debajo del logotipo.",

    logoFile: "Archivo del logotipo",
    chooseLogoFile: "Elegir archivo del logotipo",
    chooseLogo: "Elegir logotipo",
    changeLogo: "Cambiar logotipo",
    removeLogo: "Eliminar",
    logoFileHint: "Necesario para exportar en PNG.",
    logoUrl: "URL del logotipo alojado",
    logoUrlHint: "Opcional, pero recomendado para exportar en HTML (lee la nota de abajo).",
    logoWidth: (width: number) => `Ancho del logotipo: ${width} px`,
    logoWidened: (width: number) =>
      `La firma se ensanchó a ${width} px para que quepa el logotipo. El texto mantiene su tamaño.`,
    logoWidensPast: (width: number) =>
      `A partir de ${width} px, la firma se ensancha para que quepa el logotipo. El texto mantiene su tamaño.`,

    clientsHeading: "Qué se conserva en cada cliente de correo",
    htmlNoteBefore:
      "La exportación HTML usa tablas y estilos en línea, lo más cercano a lo universal que permite el correo. Outlook en Windows la muestra a través de Word: ignora ",
    htmlNoteAfter:
      ", así que ahí la tarjeta y las etiquetas salen cuadradas. En todos los demás —Gmail, Apple Mail, Outlook para Mac y la web— se conserva el aspecto redondeado.",
    pngNote:
      "El PNG se ve idéntico en todas partes y agrega el brillo decorativo que el HTML no puede llevar, pero no tiene nada en lo que se pueda hacer clic, y los clientes que bloquean imágenes de forma predeterminada mostrarán un recuadro vacío en lugar de tu firma. Úsalo cuando el aspecto importe más que los enlaces.",
    inlineLogoBefore: "Tu logotipo está incrustado en el HTML como una URL ",
    inlineLogoAfter:
      ". Gmail las elimina, así que quienes lo reciban ahí verán una imagen rota. Para evitarlo, aloja el logotipo en un sitio público y pega su URL arriba; la exportación en PNG no se ve afectada.",
    reloadWarning: "Si recargas la página, el formulario se borra y no hay forma de recuperarlo.",
  },
});
