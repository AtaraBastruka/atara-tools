/**
 * Sample CVs for the "Load example" button, one per CV language. They
 * exercise every section kind, both entry layouts (with and without
 * details), a still-current job and the bullet and link syntax — so the
 * example doubles as a demonstration of what the editor can do.
 *
 * Fictional throughout: invented people and organisations, reserved
 * example.com addresses and 555-01xx phone numbers. See the catalog
 * convention on placeholder copy.
 */

import {
  CV_VERSION,
  createId,
  DEFAULT_SETTINGS,
  EMPTY_PERSONAL,
  type CvDocument,
  type CvLanguage,
  type Entry,
  type Item,
  type PresetId,
  type Section,
} from "./model";

function entry(fields: Partial<Omit<Entry, "id">>): Entry {
  return {
    id: createId(),
    title: "",
    subtitle: "",
    location: "",
    start: { year: "", month: null },
    end: { year: "", month: null },
    current: false,
    details: "",
    ...fields,
  };
}

function item(label: string, detail: string): Item {
  return { id: createId(), label, detail };
}

function base(preset: PresetId) {
  return { id: createId(), preset, title: "", hidden: false };
}

const ALL = { subtitle: true, location: true, dates: true, details: true };
const NO_DETAILS = { ...ALL, details: false };

function englishSections(): Section[] {
  return [
    {
      ...base("experience"),
      kind: "entries",
      fields: ALL,
      entries: [
        entry({
          title: "Harbor Lane Coffee | Operations",
          subtitle: "Warehouse Lead",
          location: "Springfield",
          start: { year: "2023", month: 4 },
          end: { year: "2025", month: 7 },
          details: [
            "- Managed stock and supplies for **4 stores**, with weekly counts tracked in Excel.",
            "- Received, checked and stored deliveries from suppliers and the central warehouse.",
            "- Prepared and dispatched supply orders to each store on schedule.",
            "- Flagged products close to expiry, cutting waste by about 15%.",
            "- Opened and closed the warehouse and kept the space clean and organized.",
          ].join("\n"),
        }),
        entry({
          title: "Lumen Data Group | Innovation",
          subtitle: "Junior Data Analyst (Intern)",
          location: "Riverside",
          start: { year: "2025", month: 8 },
          current: true,
          details: [
            "- Wrote SQL queries and analysis in Snowflake for the compliance team.",
            "- Automated a weekly report that used to take 6–7 hours by hand.",
            "- Documented queries and processes, and presented results to team leads.",
          ].join("\n"),
        }),
      ],
    },
    {
      ...base("education"),
      kind: "entries",
      fields: NO_DETAILS,
      entries: [
        entry({
          title: "Westbrook Technical University",
          subtitle: "B.Sc. in Systems and Computer Engineering",
          location: "Springfield",
          start: { year: "2020", month: 4 },
          end: { year: "2025", month: 7 },
        }),
        entry({
          title: "Oak Valley High School",
          subtitle: "High School Diploma, Science track",
          location: "Oak Valley",
          start: { year: "2017", month: 3 },
          end: { year: "2019", month: 12 },
        }),
      ],
    },
    {
      ...base("certifications"),
      kind: "text",
      body: [
        "- Speaker, *Cross-platform desktop apps with Electron* — Campus Tech Clinics (10/2023)",
        "- Database Fundamentals with MySQL — online course (08/2022)",
        "- Version Control with Git — online course (08/2022)",
      ].join("\n"),
    },
    {
      ...base("skills"),
      kind: "text",
      body: [
        "- Teamwork, problem solving, critical thinking, organization and punctuality",
        "- SQL (SQL Server, Snowflake, MySQL), Python, HTML, Git",
        "- Excel, Word, PowerPoint, Canva, Figma",
      ].join("\n"),
    },
    {
      ...base("languages"),
      kind: "items",
      items: [item("English", "Native"), item("Spanish", "Intermediate (B1)")],
      onRequest: false,
      onRequestNote: "",
    },
    {
      ...base("references"),
      kind: "items",
      items: [item("Jordan Avery – Lumen Data Group", "Data Team Lead\nPhone: +1 555 0142")],
      onRequest: false,
      onRequestNote: "",
    },
  ];
}

function spanishSections(): Section[] {
  return [
    {
      ...base("experience"),
      kind: "entries",
      fields: ALL,
      entries: [
        entry({
          title: "Café Puerto Alto | Administración",
          subtitle: "Encargado de bodega",
          location: "Santiago, Veraguas",
          start: { year: "2023", month: 4 },
          end: { year: "2025", month: 7 },
          details: [
            "- Gestión y control del inventario de insumos para **4 tiendas**, con conteos semanales en Excel.",
            "- Recepción, verificación y almacenamiento de pedidos de proveedores y de la bodega central.",
            "- Preparación y despacho de pedidos de insumos para las diferentes tiendas.",
            "- Identificación de productos próximos a vencer, reduciendo las mermas cerca de un 15%.",
            "- Apertura, cierre y organización general de la bodega.",
          ].join("\n"),
        }),
        entry({
          title: "Grupo Lumen | Transformación e Innovación",
          subtitle: "Analista de datos junior (pasante)",
          location: "Ciudad de Panamá",
          start: { year: "2025", month: 8 },
          current: true,
          details: [
            "- Desarrollo de consultas SQL y análisis de información en Snowflake.",
            "- Automatización de un reporte semanal que tomaba entre 6 y 7 horas de forma manual.",
            "- Documentación de consultas y procesos, y presentación de resultados ante líderes del equipo.",
          ].join("\n"),
        }),
      ],
    },
    {
      ...base("education"),
      kind: "entries",
      fields: NO_DETAILS,
      entries: [
        entry({
          title: "UNIVERSIDAD TÉCNICA DEL ISTMO",
          subtitle: "Licenciatura en Ingeniería de Sistemas y Computación",
          location: "Santiago, Veraguas",
          start: { year: "2020", month: 4 },
          end: { year: "2025", month: 7 },
        }),
        entry({
          title: "INSTITUTO VALLE VERDE",
          subtitle: "Bachiller en Ciencias",
          location: "Santa Fe, Veraguas",
          start: { year: "2017", month: 3 },
          end: { year: "2019", month: 12 },
        }),
      ],
    },
    {
      ...base("certifications"),
      kind: "text",
      title: "Certificaciones y participaciones",
      body: [
        "- Expositor en las Clínicas Informáticas con el tema *Aplicaciones de escritorio multiplataforma con Electron* (10/2023).",
        "- Curso de principios de bases de datos con MySQL (08/2022).",
        "- Curso de control de versiones con Git (08/2022).",
      ].join("\n"),
    },
    {
      ...base("skills"),
      kind: "text",
      body: [
        "- Trabajo en equipo, resolución de problemas, pensamiento crítico, organización y puntualidad.",
        "- Bases de datos relacionales (SQL Server, Snowflake y MySQL), Python, HTML y Git.",
        "- Herramientas de ofimática (Word, Excel, PowerPoint) y de diseño (Canva, Figma).",
      ].join("\n"),
    },
    {
      ...base("languages"),
      kind: "items",
      items: [item("Español", "(Nativo)"), item("Inglés", "(Básico/Intermedio)")],
      onRequest: false,
      onRequestNote: "",
    },
    {
      ...base("references"),
      kind: "items",
      items: [item("Andrea Solís – Grupo Lumen", "Líder del equipo de datos\nTel. +507 555-0142")],
      onRequest: false,
      onRequestNote: "",
    },
  ];
}

export function createExampleCv(language: CvLanguage, template = DEFAULT_SETTINGS.template): CvDocument {
  const isSpanish = language === "es";
  return {
    version: CV_VERSION,
    settings: { ...DEFAULT_SETTINGS, template, language },
    personal: {
      ...EMPTY_PERSONAL,
      fullName: isSpanish ? "Mariana R. Castillo" : "Alex J. Rivera",
      headline: "",
      location: isSpanish ? "David, Chiriquí, Panamá" : "Springfield, USA",
      email: isSpanish ? "mariana.castillo@example.com" : "alex.rivera@example.com",
      phone: isSpanish ? "+507 555-0199" : "+1 555 0199",
      linkedin: isSpanish ? "linkedin.com/in/tu-perfil" : "linkedin.com/in/your-profile",
    },
    sections: isSpanish ? spanishSections() : englishSections(),
  };
}
