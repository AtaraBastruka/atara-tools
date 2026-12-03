import { defineMessages } from "@/i18n/locales";

/** Strings for the home page and the site-wide metadata. */
export const siteMessages = defineMessages({
  en: {
    description:
      "A small catalog of browser-based utilities. Everything runs locally in your browser.",
    tagline: "A small, growing catalog of browser-based utilities.",
    catalogEmpty: "Tool catalog coming soon.",
    searchLabel: "Search tools",
    searchPlaceholder: "Search tools…",
    searchResults: (count: number) => (count === 1 ? "1 tool" : `${count} tools`),
    searchEmpty: (query: string) => `No tools match “${query}”.`,
    searchClear: "Clear search",
    notFoundTitle: "Page not found",
    notFoundBody: "There's nothing at this address. The link may be mistyped, or the page may have moved.",
    notFoundCta: "Go to the catalog",
    notFoundTools: "Or open a tool",
  },
  es: {
    description:
      "Un pequeño catálogo de utilidades web. Todo se ejecuta localmente en tu navegador.",
    tagline: "Un catálogo pequeño y en crecimiento de utilidades para el navegador.",
    catalogEmpty: "El catálogo de herramientas llegará pronto.",
    searchLabel: "Buscar herramientas",
    searchPlaceholder: "Buscar herramientas…",
    searchResults: (count: number) => (count === 1 ? "1 herramienta" : `${count} herramientas`),
    searchEmpty: (query: string) => `Ninguna herramienta coincide con «${query}».`,
    searchClear: "Borrar la búsqueda",
    notFoundTitle: "Página no encontrada",
    notFoundBody: "No hay nada en esta dirección. Puede que el enlace esté mal escrito o que la página se haya movido.",
    notFoundCta: "Ir al catálogo",
    notFoundTools: "O abre una herramienta",
  },
});
