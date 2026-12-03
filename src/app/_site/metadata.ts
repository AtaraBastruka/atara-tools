import type { Metadata } from "next";
import { DEFAULT_LOCALE, LOCALES, localePath, type Locale } from "@/i18n/locales";
import { siteMessages } from "./messages";

const SITE_NAME = "Atara Tools";

/**
 * Absolute base for canonical and hreflang URLs. Search engines ignore
 * relative hreflang links, so these need a real origin: SITE_URL when set
 * at build time, otherwise the production domain Vercel exposes to every
 * build. With neither (a local build), the links stay relative.
 */
function siteUrl(): URL | undefined {
  if (process.env.SITE_URL) return new URL(process.env.SITE_URL);
  const vercelDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return vercelDomain ? new URL(`https://${vercelDomain}`) : undefined;
}

export function siteMetadata(locale: Locale): Metadata {
  return {
    metadataBase: siteUrl(),
    title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
    description: siteMessages[locale].description,
  };
}

/**
 * Canonical URL plus one hreflang link per locale, so search engines show
 * Spanish speakers the Spanish page and everyone else the English one.
 * `path` is the locale-free path ("/", "/tools/cv-builder").
 */
export function localeAlternates(locale: Locale, path: string): Metadata["alternates"] {
  return {
    canonical: localePath(locale, path),
    languages: {
      ...Object.fromEntries(LOCALES.map((each) => [each, localePath(each, path)])),
      "x-default": localePath(DEFAULT_LOCALE, path),
    },
  };
}
