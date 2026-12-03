import Link from "next/link";
import { localePath, type Locale } from "@/i18n/locales";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { shellMessages } from "./messages";
import { ThemeToggle } from "./ThemeToggle";

/**
 * Persistent chrome wrapping every route: branding, primary nav, the
 * language switcher and the theme toggle. Stays mounted across navigation;
 * never reaches into or constrains whatever a tool renders inside it.
 *
 * A server component, so it takes the locale as a prop; the client pieces
 * inside it read the same locale from LocaleProvider.
 */
export function AppShell({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const t = shellMessages[locale];

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-border">
        <nav
          aria-label={t.primaryNav}
          className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-4"
        >
          <Link href={localePath(locale, "/")} className="text-lg font-semibold tracking-tight">
            Atara Tools
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </nav>
      </header>
      <div className="flex flex-1 flex-col">{children}</div>
      <footer className="border-t border-border px-6 py-4 text-center text-xs text-foreground/50">
        {t.footer}
      </footer>
    </div>
  );
}
