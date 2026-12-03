"use client";

import { createContext, use } from "react";
import { DEFAULT_LOCALE, type Locale, type Localized } from "./locales";

// Defaults to English so a component rendered outside any provider (most
// unit tests) behaves exactly as it did before the site had locales.
const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/**
 * Makes the page's locale available to client components. The root layout
 * of each locale renders one around the whole page; server components get
 * the locale as a prop instead, since they can't read context.
 */
export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export function useLocale(): Locale {
  return use(LocaleContext);
}

/** The current locale's strings from a defineMessages() bundle. */
export function useMessages<T>(messages: Localized<T>): T {
  return messages[useLocale()];
}
