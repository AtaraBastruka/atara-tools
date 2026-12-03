import Link from "next/link";
import { localePath, type Locale } from "@/i18n/locales";
import { getCategoryGroups } from "@/lib/tools-registry";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { shellMessages } from "./messages";
import { ThemeSwitcher } from "./ThemeSwitcher";
import { ToolsMenu, type ToolsMenuGroup } from "./ToolsMenu";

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
  // Resolved here, on the server, so the client menu gets plain strings and
  // links rather than the registry and every tool's loader.
  const menuGroups: ToolsMenuGroup[] = getCategoryGroups().map((group) => ({
    label: group.label[locale],
    tools: group.tools.map(({ manifest }) => ({
      slug: manifest.slug,
      title: manifest.title[locale],
      href: localePath(locale, `/tools/${manifest.slug}`),
    })),
  }));

  return (
    <div className="flex flex-1 flex-col">
      {/* First stop for a keyboard: jump past the header straight to the page. */}
      <a
        href="#main"
        className="fixed left-4 top-3 z-50 -translate-y-20 rounded-default bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground shadow-lg transition-transform focus:translate-y-0 motion-reduce:transition-none"
      >
        {t.skipToContent}
      </a>
      {/* Padding outside the max-width box, as ToolShell does, so the logo
          lines up with the left edge of the page content below it. */}
      <header className="border-b border-border px-6">
        <nav
          aria-label={t.primaryNav}
          className="relative mx-auto flex max-w-7xl items-center justify-between gap-4 py-2.5"
        >
          <div className="flex items-center gap-2 sm:gap-5">
            <Link
              href={localePath(locale, "/")}
              className="inline-flex min-h-11 items-center rounded-default text-lg font-semibold tracking-tight"
            >
              Atara Tools
            </Link>
            <ToolsMenu groups={menuGroups} />
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeSwitcher />
          </div>
        </nav>
      </header>
      {/* The one <main> landmark on every route; pages render inside it. */}
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        {children}
      </main>
      <footer className="border-t border-border px-6 py-4 text-center text-xs text-muted-foreground">
        {t.footer}
      </footer>
    </div>
  );
}
