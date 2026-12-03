import { defineMessages } from "@/i18n/locales";

/** Strings the site chrome shows on every page, around whatever a tool renders. */
export const shellMessages = defineMessages({
  en: {
    primaryNav: "Primary",
    footer: "Everything here runs locally in your browser. Nothing is uploaded.",
    themeToggle: "Toggle color theme",
    themeLight: "Light",
    themeDark: "Dark",
    language: "Language",
  },
  es: {
    primaryNav: "Principal",
    footer: "Todo se ejecuta localmente en tu navegador. No se sube nada.",
    themeToggle: "Cambiar el tema de color",
    themeLight: "Claro",
    themeDark: "Oscuro",
    language: "Idioma",
  },
});
