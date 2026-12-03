"use client";

import { usePathname } from "next/navigation";
import { useLocale, useMessages } from "@/i18n/LocaleProvider";
import { LOCALE_NAMES, LOCALES, localePath, splitLocalePath } from "@/i18n/locales";
import { shellMessages } from "./messages";

/**
 * Links to the page you're on, in each language. Plain <a> rather than
 * next/link on purpose: each locale has its own root layout (so <html lang>
 * is right in the static HTML), and Next.js always does a full page load
 * between root layouts anyway.
 *
 * Shows the short code ("EN", "ES") to stay compact in the header; the
 * accessible name is the language's own name, which starts with that code,
 * so a voice command of what's on screen still matches it.
 */
export function LanguageSwitcher() {
  const locale = useLocale();
  const t = useMessages(shellMessages);
  // usePathname() is null outside the App Router (e.g. in unit tests);
  // fall back to the home page, which exists in every locale.
  const { path } = splitLocalePath(usePathname() ?? "/");

  return (
    <ul
      aria-label={t.language}
      className="flex items-center gap-0.5 rounded-default border border-border p-0.5 text-sm"
    >
      {LOCALES.map((target) => {
        const isCurrent = target === locale;
        return (
          <li key={target}>
            <a
              href={localePath(target, path)}
              hrefLang={target}
              lang={target}
              aria-label={LOCALE_NAMES[target]}
              aria-current={isCurrent ? "true" : undefined}
              className={`flex min-w-9 items-center justify-center rounded-[calc(var(--radius)_-_2px)] px-2 py-1 font-medium transition pointer-coarse:min-h-11 pointer-coarse:min-w-11 ${
                isCurrent
                  ? "bg-foreground/10 text-foreground"
                  : "text-foreground/60 hover:bg-foreground/5 hover:text-foreground"
              }`}
            >
              {target.toUpperCase()}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
