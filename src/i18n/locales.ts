/**
 * The languages the site is published in, and how a locale maps to a URL.
 *
 * English keeps the unprefixed URLs the site always had (`/`,
 * `/tools/cv-builder`), so links people already shared keep working.
 * Every other locale lives under its own prefix (`/es`, `/es/tools/...`).
 * Each locale is built to static HTML ahead of time (`output: "export"`),
 * so there is no middleware and no redirect: the URL alone decides the
 * language.
 */

export const LOCALES = ["en", "es"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

/** A value written once per locale: a string, a function, or a whole bundle of strings. */
export type Localized<T> = Record<Locale, T>;

/** Each language named in its own language, as a language switcher should show it. */
export const LOCALE_NAMES: Localized<string> = {
  en: "English",
  es: "Español",
};

const PREFIX: Localized<string> = {
  en: "",
  es: "/es",
};

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

/**
 * The URL of `path` in `locale`. `path` is the locale-free path, starting
 * with "/": localePath("es", "/") is "/es", localePath("es",
 * "/tools/cv-builder") is "/es/tools/cv-builder".
 */
export function localePath(locale: Locale, path: string): string {
  const prefix = PREFIX[locale];
  if (!prefix) return path;
  return path === "/" ? prefix : `${prefix}${path}`;
}

/**
 * The inverse of localePath: which locale a URL path belongs to, and the
 * path without its prefix. "/es/tools/x" gives { locale: "es", path:
 * "/tools/x" }; "/tools/x" gives { locale: "en", path: "/tools/x" }.
 */
export function splitLocalePath(pathname: string): { locale: Locale; path: string } {
  for (const locale of LOCALES) {
    const prefix = PREFIX[locale];
    if (!prefix) continue;
    if (pathname === prefix) return { locale, path: "/" };
    if (pathname.startsWith(`${prefix}/`)) {
      return { locale, path: pathname.slice(prefix.length) };
    }
  }
  return { locale: DEFAULT_LOCALE, path: pathname || "/" };
}

/**
 * Declares the strings a module shows, once per locale:
 *
 *   export const messages = defineMessages({
 *     en: { save: "Save", pages: (n: number) => `${n} pages` },
 *     es: { save: "Guardar", pages: (n: number) => `${n} páginas` },
 *   });
 *
 * The shape is inferred from `en` alone, and every other locale must match
 * it exactly: a missing Spanish string, an extra key or a function with a
 * different signature fails typecheck instead of showing up as a gap on the
 * page.
 */
export function defineMessages<T>(
  messages: { en: T } & Record<Exclude<Locale, "en">, NoInfer<T>>,
): Localized<T> {
  return messages;
}
