/**
 * Every string the CV Builder's editor shows, per UI locale.
 *
 * This is the editor's language, which follows the page (/ or /es). It is
 * separate from the CV's own language (settings.language), which decides
 * the words printed in the CV itself — section titles, month names,
 * "Present" — and lives in ./i18n.ts and the presets in ./model.ts.
 * Someone using the Spanish editor can still write an English CV.
 *
 * `**text**` inside a string marks a button name to show in bold; render
 * such strings with <RichMessage> from @/components/ui/RichMessage.
 */

import { defineMessages } from "@/i18n/locales";
import type {
  CvLanguage,
  EntriesSection,
  EntryFields,
  ItemsSection,
  PageSize,
  PersonalInfo,
  PresetId,
  SectionKind,
  TextSection,
} from "./model";
import type { PhotoErrorCode } from "./photo";

/** Field labels for one kind of dated entry (a job, a school…). */
export interface EntryLabels {
  title: string;
  subtitle: string;
  /** Checkbox for an entry still in progress. */
  current: string;
  /** Singular noun: "Add job", "Untitled job", "Fields on each job". */
  noun: string;
  /** Plural noun: "3 jobs". */
  nouns: string;
}

/** Field labels for one kind of name + detail pair (a language, a reference…). */
export interface ItemLabels {
  label: string;
  detail: string;
  noun: string;
  nouns: string;
}

export interface FieldText {
  label: string;
  hint?: string;
  placeholder?: string;
}

type PersonalTextKey = Exclude<keyof PersonalInfo, "photo">;
type EntryLabelKey = "experience" | "education" | "projects" | "volunteering" | "custom";
type ItemLabelKey = "languages" | "references" | "custom";
type TextPlaceholderKey = "summary" | "certifications" | "skills" | "awards" | "interests" | "custom";

export const cvMessages = defineMessages({
  en: {
    loading: "Loading the CV builder…",

    settings: {
      design: "Design",
      cvLanguage: "CV language",
      paper: "Paper",
    },
    pageSizes: { letter: "Letter", a4: "A4" } satisfies Record<PageSize, string>,

    actions: {
      chooseFile: "Choose a CV .json file",
      open: "Open",
      drafts: "Drafts",
      saveCopy: "Save copy",
      startOver: "Start over",
      saveAsPdf: "Save as PDF",
    },

    notices: {
      printFailed: "The print dialog couldn't be opened. Check that pop-ups aren't blocked, then try again.",
      exported: "Saved a .json copy. Import it here any time to keep editing.",
      notACv: (fileName: string) => `“${fileName}” isn't a CV saved from this tool.`,
      unreadable: "That file couldn't be read. Try a different one.",
      exportedForAi: "Saved a copy for AI, without your name or contact details.",
      opened: (fileName: string) => `Opened “${fileName}”.`,
      openedAsNew: (fileName: string) =>
        `Opened “${fileName}” as a new draft. The CV you had open is still in Drafts.`,
      detailsRestored: "Your name and contact details were filled back in from your draft.",
      detailsMissing: "This copy for AI has no name or contact details: add them under Personal details.",
      startedNew: "Started a new CV.",
      sectionAdded: (title: string) => `Added the ${title} section.`,
      draftOpened: (name: string) => `Opened “${name}”.`,
      draftCreated: "Started a new CV. Your other drafts are in Drafts.",
      draftDuplicated: (name: string) => `Made a copy of “${name}”. You're editing the copy.`,
      draftMissing: "That draft couldn't be opened. It may have been deleted in another tab.",
    },

    sectionsHeading: "Sections",
    addSection: "Add section",

    storage: {
      local:
        "Your CVs are saved in this browser only, so they're here when you come back — nothing is uploaded. On a shared computer, delete them from **Drafts** when you're done.",
      copy: "**Save copy** downloads a .json file you can open here later, on any device: complete, or without your personal details to share with an AI.",
      failed:
        "This browser refused to keep the draft (storage full or private mode). Use Save copy so you don't lose your work.",
    },

    preview: {
      empty: "Your CV appears here as you type.",
      loadExample: "Load an example",
      exampleNote: (language: string) => `A made-up CV in ${language} to see how it works. Start over to clear it.`,
      /** The CV languages, named in the editor's language. */
      languageNames: { en: "English", es: "Spanish" } satisfies Record<CvLanguage, string>,
      printHint:
        "**Save as PDF** opens your browser's print dialog — choose **Save as PDF** as the destination. The text stays real text, so applicant tracking systems can read every word.",
      frameTitle: "CV preview",
      pageCount: (pages: number) => (pages === 1 ? "1 page" : `${pages} pages`),
      breaksHint: " · dashed lines mark where pages are expected to break",
      pageMarker: (page: number) => `Page ${page}`,
    },

    undo: { undo: "Undo", dismiss: "Dismiss" },

    drafts: {
      title: "Your drafts",
      intro:
        "Keep one CV per language, or one for someone else, without losing yours. Drafts are saved in this browser only.",
      newCv: "New CV",
      untitled: "Untitled CV",
      current: "Open now",
      notSaved: "Empty, not saved yet",
      inLanguage: (language: string) => `In ${language}`,
      edited: (date: string) => `edited ${date}`,
      open: "Open",
      openLabel: (name: string) => `Open ${name}`,
      duplicate: "Duplicate",
      duplicateLabel: (name: string) => `Duplicate ${name}`,
      delete: "Delete",
      deleteLabel: (name: string) => `Delete ${name}`,
      confirmDelete: (name: string) => `Delete “${name}” from this browser? This can't be undone.`,
      confirm: "Delete",
      cancel: "Cancel",
      deleted: (name: string) => `Deleted “${name}”.`,
      deleteFailed: "This browser couldn't delete the draft. Try again.",
    },

    saveCopy: {
      title: "Save a copy",
      full: "Complete copy",
      fullHint: "Everything in this draft, photo included. Open it here later, on this device or another.",
      downloadFull: "Download complete copy",
      ai: "Copy for AI",
      aiHint:
        "For asking an AI to review, improve or translate your CV. It leaves out your name, contact details, photo and references. Your headline and sections go as you wrote them.",
      downloadAi: "Download copy for AI",
      copyAi: "Copy to clipboard",
      copied: "Copied",
      copiedAnnouncement: "Copied to the clipboard.",
      copyFailed: "Your browser didn't allow copying. Download the file instead.",
      aiReturn:
        "Open the AI's answer here with **Open** (save it as a .json file first): your name and contact details are filled back in from this draft.",
      /** Written into the copy for AI, for the AI to read. */
      instructions:
        "CV exported from the Atara Tools CV builder to share with an AI assistant. The person's name, contact details, photo and references were left out on purpose: leave those fields empty. Edit the text as you're asked (wording, translation, new entries) and reply with the complete JSON, keeping its structure, keys and ids, so it can be opened in the CV builder again. New entries and items may leave out \"id\". To translate, also change settings.language (\"en\" or \"es\"); an empty section \"title\" follows that language, so leave it empty. Lines starting with \"- \" are bullets; **bold** and *italic* work too. Sections with \"hidden\": true are kept but not printed.",
    },

    importChoice: {
      title: (fileName: string) => `Open “${fileName}”`,
      asNew: "Open as a new draft",
      asNewHint: (name: string) => `“${name}” stays as it is, in Drafts.`,
      replace: (name: string) => `Replace “${name}”`,
      replaceHint: "You can undo this right after.",
    },

    /** Reorder / remove buttons and their announcements, for any card. */
    card: {
      moveUp: (name: string) => `Move ${name} up`,
      moveDown: (name: string) => `Move ${name} down`,
      moved: (name: string, up: boolean) => `Moved ${name} ${up ? "up" : "down"}.`,
      remove: (name: string) => `Remove ${name}`,
      removed: (name: string) => `Removed “${name}”.`,
    },

    personal: {
      title: "Personal details",
      summary: "Name and contact details",
      summaryWithPhoto: "Name, contact details and photo",
      fields: {
        fullName: { label: "Full name" },
        headline: {
          label: "Headline",
          hint: "Optional — the role you're after, e.g. “Warehouse supervisor”. Leave empty to skip.",
        },
        email: { label: "Email" },
        phone: { label: "Phone" },
        location: { label: "Location", hint: "City and country is enough." },
        linkedin: { label: "LinkedIn", placeholder: "linkedin.com/in/your-name" },
        website: { label: "Website or portfolio", placeholder: "Optional" },
      } satisfies Record<PersonalTextKey, FieldText>,
      photo: {
        label: "Photo",
        hint: "Optional. Cropped to a square on this device — never uploaded.",
        choose: "Choose a photo",
        add: "Add photo",
        change: "Change photo",
        processing: "Processing…",
        remove: "Remove",
        alt: "Your CV photo",
        errors: {
          type: "That file type isn't supported. Use a JPG, PNG or WebP image.",
          size: "That image is larger than 20 MB. Try a smaller one.",
          unreadable: "That image couldn't be read. Try a different file.",
          process: "Your browser couldn't process the image.",
          unknown: "That image couldn't be used. Try a different file.",
        } satisfies Record<PhotoErrorCode | "unknown", string>,
      },
    },

    section: {
      region: (title: string) => `${title} section`,
      empty: "Empty — open to fill in",
      hidden: "Hidden",
      show: (title: string) => `Show ${title} in the PDF`,
      hide: (title: string) => `Hide ${title} from the PDF`,
      removed: (title: string) => `Removed the “${title}” section.`,
      titleLabel: "Section title",
      titleHint: (defaultTitle: string) => `Leave empty to use “${defaultTitle}”, which follows the CV language.`,
      kindName: {
        entries: "Entries section",
        text: "Text section",
        items: "Items section",
      } satisfies Record<SectionKind, string>,
      fieldsOn: (noun: string) => `Fields on each ${noun}`,
      fieldNames: { location: "Location", dates: "Dates", details: "Details" },
      add: (noun: string) => `Add ${noun}`,
      count: (count: number, labels: { noun: string; nouns: string }) =>
        `${count} ${count === 1 ? labels.noun : labels.nouns}`,
      content: "Content",
      thisItem: "this item",
    },

    references: {
      private: "Keep references private",
      privateHint: (note: string) =>
        `The PDF shows “${note}” under the heading instead of names and contact details.`,
      note: "Text to print",
      noteHint: (defaultNote: string) => `Leave empty to use “${defaultNote}”, which follows the CV language.`,
      kept: (count: number) =>
        count === 1
          ? "Your reference stays saved in this draft, but isn't printed."
          : `Your ${count} references stay saved in this draft, but aren't printed.`,
    },

    entry: {
      untitled: (noun: string) => `Untitled ${noun}`,
      location: "Location",
      start: "Start",
      end: "End",
      month: "Month",
      year: "Year",
      monthOf: (legend: string) => `${legend} month`,
      yearOf: (legend: string) => `${legend} year`,
      details: "Details",
      detailsPlaceholder: "- What you did, one achievement per line\n- Numbers help: “cut waste by 15%”",
    },

    /** The editor's month picker. The CV prints its own abbreviations (./i18n.ts). */
    months: [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ],

    richText: {
      toolbar: (label: string) => `${label} formatting`,
      bold: (shortcut: string) => `Bold (${shortcut}B)`,
      italic: (shortcut: string) => `Italic (${shortcut}I)`,
      bullets: "Bulleted list",
      link: "Link",
      boldText: "bold text",
      italicText: "italic text",
      linkText: "link text",
      hintBulletBefore: "Start a line with",
      hintBulletAfter: "for a bullet",
      hintBold: "**bold**",
      hintItalic: "*italic*",
    },

    dialog: {
      title: "Add a section",
      suggested: "Suggested",
      custom: "Your own section",
      customHint: "For anything else — publications, hobbies, licenses, shifts you covered…",
      titlePlaceholder: "e.g. Licenses",
      titleError: "Give the section a title — it prints as its heading.",
      kindLegend: "What goes in it?",
      kinds: {
        entries: {
          label: "Entries with dates",
          description: "Repeatable records, like jobs, courses or events: a title, then the fields you pick below.",
        },
        text: {
          label: "Text or bullet list",
          description: "Free text — a paragraph, or one point per line. Like skills or a profile.",
        },
        items: {
          label: "Short name + detail pairs",
          description: "A name in bold with a line or two under it. Like languages or references.",
        },
      } satisfies Record<SectionKind, { label: string; description: string }>,
      fieldsLegend: "Each entry has a title, plus:",
      fieldOptions: {
        subtitle: { label: "Subtitle", hint: "a second line, like your role" },
        location: { label: "Location", hint: "city or place" },
        dates: { label: "Dates", hint: "start and end month" },
        details: { label: "Details", hint: "bullet points or a description" },
      } satisfies Record<keyof EntryFields, { label: string; hint: string }>,
      fieldsLater: "You can change these later from the section.",
      submit: "Add section",
    },

    /** One line per built-in section, in the "Add section" dialog. */
    presetBlurbs: {
      summary: "A short paragraph about who you are and what you're after.",
      experience: "Jobs, with dates and what you did in each.",
      education: "Schools, degrees and programs.",
      projects: "Things you built or led, with a short description.",
      volunteering: "Unpaid work, community roles and events you helped run.",
      certifications: "Courses, certificates and licenses, one per line.",
      skills: "What you're good at, one group per line.",
      awards: "Prizes, honors and recognitions.",
      languages: "Languages you speak and how well.",
      references: "People who can vouch for you, with their contact details.",
      interests: "Hobbies and interests, if they help tell your story.",
    } satisfies Record<PresetId, string>,

    entryLabels: {
      experience: { title: "Company", subtitle: "Role", current: "I work here now", noun: "job", nouns: "jobs" },
      education: {
        title: "School",
        subtitle: "Degree or program",
        current: "Still studying",
        noun: "school",
        nouns: "schools",
      },
      projects: {
        title: "Project",
        subtitle: "Your role or tools used",
        current: "Ongoing",
        noun: "project",
        nouns: "projects",
      },
      volunteering: { title: "Organization", subtitle: "Role", current: "Ongoing", noun: "role", nouns: "roles" },
      custom: { title: "Title", subtitle: "Subtitle", current: "Ongoing", noun: "entry", nouns: "entries" },
    } satisfies Record<EntryLabelKey, EntryLabels>,

    itemLabels: {
      languages: { label: "Language", detail: "Level", noun: "language", nouns: "languages" },
      references: {
        label: "Name and company",
        detail: "Role and contact, one per line",
        noun: "reference",
        nouns: "references",
      },
      custom: { label: "Name", detail: "Details", noun: "item", nouns: "items" },
    } satisfies Record<ItemLabelKey, ItemLabels>,

    textPlaceholders: {
      summary: "Two or three sentences: your experience, strengths, and the kind of role you want.",
      certifications:
        "- Food Handler Certificate — City Health Department (05/2024)\n- Excel for Business, online course (2023)",
      skills: "- Teamwork, problem solving, punctuality\n- Excel, Word, PowerPoint",
      awards: "- Employee of the Month — March 2025",
      interests: "Cycling, photography, community radio.",
      custom: "- One point per line\n- Or write a paragraph",
    } satisfies Record<TextPlaceholderKey, string>,
  },

  es: {
    loading: "Cargando el creador de CV…",

    settings: {
      design: "Diseño",
      cvLanguage: "Idioma del CV",
      paper: "Papel",
    },
    pageSizes: { letter: "Carta", a4: "A4" },

    actions: {
      chooseFile: "Elegir un archivo .json de CV",
      open: "Abrir",
      drafts: "Borradores",
      saveCopy: "Guardar copia",
      startOver: "Empezar de nuevo",
      saveAsPdf: "Guardar como PDF",
    },

    notices: {
      printFailed:
        "No se pudo abrir el diálogo de impresión. Revisa que las ventanas emergentes no estén bloqueadas e inténtalo de nuevo.",
      exported: "Se guardó una copia .json. Ábrela aquí cuando quieras para seguir editando.",
      notACv: (fileName: string) => `“${fileName}” no es un CV guardado con esta herramienta.`,
      unreadable: "No se pudo leer ese archivo. Prueba con otro.",
      exportedForAi: "Se guardó una copia para IA, sin tu nombre ni tus datos de contacto.",
      opened: (fileName: string) => `Se abrió “${fileName}”.`,
      openedAsNew: (fileName: string) =>
        `Se abrió “${fileName}” como un borrador nuevo. El CV que tenías abierto sigue en Borradores.`,
      detailsRestored: "Tu nombre y tus datos de contacto se completaron desde tu borrador.",
      detailsMissing: "Esta copia para IA no trae nombre ni datos de contacto: agrégalos en Datos personales.",
      startedNew: "Empezaste un CV nuevo.",
      sectionAdded: (title: string) => `Se agregó la sección ${title}.`,
      draftOpened: (name: string) => `Se abrió “${name}”.`,
      draftCreated: "Empezaste un CV nuevo. Tus otros borradores están en Borradores.",
      draftDuplicated: (name: string) => `Se hizo una copia de “${name}”. Estás editando la copia.`,
      draftMissing: "No se pudo abrir ese borrador. Quizá se eliminó en otra pestaña.",
    },

    sectionsHeading: "Secciones",
    addSection: "Agregar sección",

    storage: {
      local:
        "Tus CV se guardan solo en este navegador, así que estarán aquí cuando vuelvas; no se sube nada. En un dispositivo compartido, elimínalos desde **Borradores** cuando termines.",
      copy: "**Guardar copia** descarga un archivo .json que puedes abrir aquí más tarde, en cualquier dispositivo: completo, o sin tus datos personales para compartirlo con una IA.",
      failed:
        "Este navegador no permitió guardar el borrador (almacenamiento lleno o modo privado). Usa Guardar copia para no perder tu trabajo.",
    },

    preview: {
      empty: "Tu CV aparece aquí mientras escribes.",
      loadExample: "Cargar un ejemplo",
      exampleNote: (language: string) =>
        `Un CV ficticio en ${language} para ver cómo funciona. Bórralo con “Empezar de nuevo”.`,
      languageNames: { en: "inglés", es: "español" },
      printHint:
        "**Guardar como PDF** abre el diálogo de impresión de tu navegador: elige **Guardar como PDF** como destino. El texto sigue siendo texto real, así que los sistemas de selección de personal (ATS) pueden leer cada palabra.",
      frameTitle: "Vista previa del CV",
      pageCount: (pages: number) => (pages === 1 ? "1 página" : `${pages} páginas`),
      breaksHint: " · las líneas discontinuas marcan los saltos de página previstos",
      pageMarker: (page: number) => `Página ${page}`,
    },

    undo: { undo: "Deshacer", dismiss: "Cerrar aviso" },

    drafts: {
      title: "Tus borradores",
      intro:
        "Ten un CV por idioma, o uno para otra persona, sin perder el tuyo. Los borradores se guardan solo en este navegador.",
      newCv: "CV nuevo",
      untitled: "CV sin nombre",
      current: "Abierto ahora",
      notSaved: "Vacío, aún sin guardar",
      inLanguage: (language: string) => `En ${language}`,
      edited: (date: string) => `editado el ${date}`,
      open: "Abrir",
      openLabel: (name: string) => `Abrir ${name}`,
      duplicate: "Duplicar",
      duplicateLabel: (name: string) => `Duplicar ${name}`,
      delete: "Eliminar",
      deleteLabel: (name: string) => `Eliminar ${name}`,
      confirmDelete: (name: string) => `¿Eliminar “${name}” de este navegador? No se puede deshacer.`,
      confirm: "Eliminar",
      cancel: "Cancelar",
      deleted: (name: string) => `Se eliminó “${name}”.`,
      deleteFailed: "Este navegador no pudo eliminar el borrador. Inténtalo de nuevo.",
    },

    saveCopy: {
      title: "Guardar una copia",
      full: "Copia completa",
      fullHint: "Todo lo de este borrador, con la foto incluida. Ábrela aquí más tarde, en este dispositivo o en otro.",
      downloadFull: "Descargar copia completa",
      ai: "Copia para IA",
      aiHint:
        "Para pedirle a una IA que revise, mejore o traduzca tu CV. Deja fuera tu nombre, tus datos de contacto, tu foto y tus referencias. Tu titular y tus secciones van tal como los escribiste.",
      downloadAi: "Descargar copia para IA",
      copyAi: "Copiar al portapapeles",
      copied: "Copiada",
      copiedAnnouncement: "Se copió al portapapeles.",
      copyFailed: "Tu navegador no permitió copiar. Descarga el archivo en su lugar.",
      aiReturn:
        "Abre aquí la respuesta de la IA con **Abrir** (guárdala antes como archivo .json): tu nombre y tus datos de contacto se completan desde este borrador.",
      instructions:
        "CV exportado del creador de CV de Atara Tools para compartirlo con un asistente de IA. El nombre, los datos de contacto, la foto y las referencias de la persona se omitieron a propósito: deja esos campos vacíos. Edita el texto según te pidan (redacción, traducción, entradas nuevas) y responde con el JSON completo, con la misma estructura, claves e ids, para poder abrirlo de nuevo en el creador de CV. Las entradas y los elementos nuevos pueden ir sin \"id\". Para traducir, cambia también settings.language (\"en\" o \"es\"); un \"title\" de sección vacío sigue ese idioma, así que déjalo vacío. Las líneas que empiezan con \"- \" son viñetas; también funcionan **negrita** y *cursiva*. Las secciones con \"hidden\": true se conservan, pero no se imprimen.",
    },

    importChoice: {
      title: (fileName: string) => `Abrir “${fileName}”`,
      asNew: "Abrir como borrador nuevo",
      asNewHint: (name: string) => `“${name}” se queda como está, en Borradores.`,
      replace: (name: string) => `Reemplazar “${name}”`,
      replaceHint: "Puedes deshacerlo justo después.",
    },

    card: {
      moveUp: (name: string) => `Subir ${name}`,
      moveDown: (name: string) => `Bajar ${name}`,
      moved: (name: string, up: boolean) => `${name} se movió hacia ${up ? "arriba" : "abajo"}.`,
      remove: (name: string) => `Eliminar ${name}`,
      removed: (name: string) => `Se eliminó “${name}”.`,
    },

    personal: {
      title: "Datos personales",
      summary: "Nombre y datos de contacto",
      summaryWithPhoto: "Nombre, datos de contacto y foto",
      fields: {
        fullName: { label: "Nombre completo" },
        headline: {
          label: "Titular",
          hint: "Opcional: el puesto que buscas, p. ej., “Analista de inventarios”. Déjalo vacío para omitirlo.",
        },
        email: { label: "Correo electrónico" },
        phone: { label: "Teléfono" },
        location: { label: "Ubicación", hint: "Basta con la ciudad y el país." },
        linkedin: { label: "LinkedIn", placeholder: "linkedin.com/in/tu-nombre" },
        website: { label: "Sitio web o portafolio", placeholder: "Opcional" },
      },
      photo: {
        label: "Foto",
        hint: "Opcional. Se recorta en cuadrado en este dispositivo; nunca se sube.",
        choose: "Elegir una foto",
        add: "Agregar foto",
        change: "Cambiar foto",
        processing: "Procesando…",
        remove: "Eliminar",
        alt: "Tu foto del CV",
        errors: {
          type: "Ese tipo de archivo no es compatible. Usa una imagen JPG, PNG o WebP.",
          size: "Esa imagen pesa más de 20 MB. Prueba con una más pequeña.",
          unreadable: "No se pudo leer esa imagen. Prueba con otro archivo.",
          process: "Tu navegador no pudo procesar la imagen.",
          unknown: "No se pudo usar esa imagen. Prueba con otro archivo.",
        },
      },
    },

    section: {
      region: (title: string) => `Sección ${title}`,
      empty: "Vacía: ábrela para completarla",
      hidden: "Oculta",
      show: (title: string) => `Mostrar ${title} en el PDF`,
      hide: (title: string) => `Ocultar ${title} del PDF`,
      removed: (title: string) => `Se eliminó la sección “${title}”.`,
      titleLabel: "Título de la sección",
      titleHint: (defaultTitle: string) => `Déjalo vacío para usar “${defaultTitle}”, que sigue el idioma del CV.`,
      kindName: {
        entries: "Sección de entradas",
        text: "Sección de texto",
        items: "Sección de elementos",
      },
      fieldsOn: (noun: string) => `Campos de cada ${noun}`,
      fieldNames: { location: "Ubicación", dates: "Fechas", details: "Detalles" },
      add: (noun: string) => `Agregar ${noun}`,
      count: (count: number, labels: { noun: string; nouns: string }) =>
        `${count} ${count === 1 ? labels.noun : labels.nouns}`,
      content: "Contenido",
      thisItem: "este elemento",
    },

    references: {
      private: "Mantener las referencias en privado",
      privateHint: (note: string) =>
        `El PDF muestra “${note}” bajo el título, en lugar de nombres y datos de contacto.`,
      note: "Texto que se imprime",
      noteHint: (defaultNote: string) => `Déjalo vacío para usar “${defaultNote}”, que sigue el idioma del CV.`,
      kept: (count: number) =>
        count === 1
          ? "Tu referencia sigue guardada en este borrador, pero no se imprime."
          : `Tus ${count} referencias siguen guardadas en este borrador, pero no se imprimen.`,
    },

    entry: {
      // "sin título" doesn't change with the noun's gender: "Empleo sin título", "Institución sin título".
      untitled: (noun: string) => `${noun.charAt(0).toUpperCase()}${noun.slice(1)} sin título`,
      location: "Ubicación",
      start: "Inicio",
      end: "Fin",
      month: "Mes",
      year: "Año",
      monthOf: (legend: string) => `Mes de ${legend.toLowerCase()}`,
      yearOf: (legend: string) => `Año de ${legend.toLowerCase()}`,
      details: "Detalles",
      detailsPlaceholder: "- Lo que hiciste, un logro por línea\n- Las cifras ayudan: “reduje el desperdicio un 15 %”",
    },

    months: [
      "Enero",
      "Febrero",
      "Marzo",
      "Abril",
      "Mayo",
      "Junio",
      "Julio",
      "Agosto",
      "Septiembre",
      "Octubre",
      "Noviembre",
      "Diciembre",
    ],

    richText: {
      toolbar: (label: string) => `Formato: ${label}`,
      bold: (shortcut: string) => `Negrita (${shortcut}B)`,
      italic: (shortcut: string) => `Cursiva (${shortcut}I)`,
      bullets: "Lista con viñetas",
      link: "Enlace",
      boldText: "texto en negrita",
      italicText: "texto en cursiva",
      linkText: "texto del enlace",
      hintBulletBefore: "Empieza una línea con",
      hintBulletAfter: "para una viñeta",
      hintBold: "**negrita**",
      hintItalic: "*cursiva*",
    },

    dialog: {
      title: "Agregar una sección",
      suggested: "Sugeridas",
      custom: "Tu propia sección",
      customHint: "Para todo lo demás: publicaciones, pasatiempos, licencias, turnos que cubriste…",
      titlePlaceholder: "p. ej., Licencias",
      titleError: "Ponle un título a la sección: se imprime como su encabezado.",
      kindLegend: "¿Qué va en ella?",
      kinds: {
        entries: {
          label: "Entradas con fechas",
          description: "Registros que se repiten, como empleos, cursos o eventos: un título y los campos que elijas abajo.",
        },
        text: {
          label: "Texto o lista con viñetas",
          description: "Texto libre: un párrafo o un punto por línea. Como habilidades o un perfil.",
        },
        items: {
          label: "Pares de nombre y detalle",
          description: "Un nombre en negrita con una o dos líneas debajo. Como idiomas o referencias.",
        },
      },
      fieldsLegend: "Cada entrada tiene un título y además:",
      fieldOptions: {
        subtitle: { label: "Subtítulo", hint: "una segunda línea, como tu cargo" },
        location: { label: "Ubicación", hint: "ciudad o lugar" },
        dates: { label: "Fechas", hint: "mes de inicio y de fin" },
        details: { label: "Detalles", hint: "viñetas o una descripción" },
      },
      fieldsLater: "Puedes cambiarlos después desde la sección.",
      submit: "Agregar sección",
    },

    presetBlurbs: {
      summary: "Un párrafo breve sobre quién eres y qué buscas.",
      experience: "Empleos, con fechas y lo que hiciste en cada uno.",
      education: "Instituciones, títulos y programas.",
      projects: "Cosas que creaste o lideraste, con una breve descripción.",
      volunteering: "Trabajo no remunerado, roles comunitarios y eventos que ayudaste a organizar.",
      certifications: "Cursos, certificados y licencias, uno por línea.",
      skills: "Lo que mejor sabes hacer, un grupo por línea.",
      awards: "Premios, distinciones y reconocimientos.",
      languages: "Los idiomas que hablas y tu nivel.",
      references: "Personas que pueden dar referencias sobre ti, con sus datos de contacto.",
      interests: "Pasatiempos e intereses, si ayudan a contar tu historia.",
    },

    entryLabels: {
      experience: {
        title: "Empresa",
        subtitle: "Cargo",
        current: "Trabajo aquí actualmente",
        noun: "empleo",
        nouns: "empleos",
      },
      education: {
        title: "Institución",
        subtitle: "Título o programa",
        current: "Sigo estudiando",
        noun: "institución",
        nouns: "instituciones",
      },
      projects: {
        title: "Proyecto",
        subtitle: "Tu rol o herramientas usadas",
        current: "En curso",
        noun: "proyecto",
        nouns: "proyectos",
      },
      volunteering: { title: "Organización", subtitle: "Rol", current: "En curso", noun: "rol", nouns: "roles" },
      custom: { title: "Título", subtitle: "Subtítulo", current: "En curso", noun: "entrada", nouns: "entradas" },
    },

    itemLabels: {
      languages: { label: "Idioma", detail: "Nivel", noun: "idioma", nouns: "idiomas" },
      references: {
        label: "Nombre y empresa",
        detail: "Cargo y contacto, uno por línea",
        noun: "referencia",
        nouns: "referencias",
      },
      custom: { label: "Nombre", detail: "Detalles", noun: "elemento", nouns: "elementos" },
    },

    textPlaceholders: {
      summary: "Dos o tres oraciones: tu experiencia, tus fortalezas y el tipo de puesto que buscas.",
      certifications:
        "- Certificado de manipulación de alimentos — Departamento de Salud (05/2024)\n- Excel para negocios, curso en línea (2023)",
      skills: "- Trabajo en equipo, resolución de problemas, puntualidad\n- Excel, Word, PowerPoint",
      awards: "- Premio a la excelencia en el servicio — marzo de 2025",
      interests: "Ciclismo, fotografía, radio comunitaria.",
      custom: "- Un punto por línea\n- O escribe un párrafo",
    },
  },
});

export type CvMessages = (typeof cvMessages)["en"];

function hasKey<K extends string>(record: Record<K, unknown>, key: string | null): key is K {
  return key !== null && Object.prototype.hasOwnProperty.call(record, key);
}

/** Field labels for an entries section: its preset's, or generic ones for a custom section. */
export function entryLabelsFor(section: EntriesSection, t: CvMessages): EntryLabels {
  return hasKey(t.entryLabels, section.preset) ? t.entryLabels[section.preset] : t.entryLabels.custom;
}

export function itemLabelsFor(section: ItemsSection, t: CvMessages): ItemLabels {
  return hasKey(t.itemLabels, section.preset) ? t.itemLabels[section.preset] : t.itemLabels.custom;
}

export function textPlaceholderFor(section: TextSection, t: CvMessages): string {
  return hasKey(t.textPlaceholders, section.preset) ? t.textPlaceholders[section.preset] : t.textPlaceholders.custom;
}
