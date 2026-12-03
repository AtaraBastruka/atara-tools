import { defineMessages } from "@/i18n/locales";

/** Strings the site chrome shows on every page, around whatever a tool renders. */
export const shellMessages = defineMessages({
  en: {
    primaryNav: "Primary",
    skipToContent: "Skip to content",
    footer: "Everything here runs locally in your browser. Nothing is uploaded.",
    tools: "Tools",
    theme: "Color theme",
    themeCurrent: (name: string) => `Color theme: ${name}`,
    themeLight: "Light",
    themeDark: "Dark",
    themeSystem: "System",
    language: "Language",
  },
  es: {
    primaryNav: "Principal",
    skipToContent: "Saltar al contenido",
    footer: "Todo se ejecuta localmente en tu navegador. No se sube nada.",
    tools: "Herramientas",
    theme: "Tema de color",
    themeCurrent: (name: string) => `Tema de color: ${name}`,
    themeLight: "Claro",
    themeDark: "Oscuro",
    themeSystem: "Sistema",
    language: "Idioma",
  },
});
