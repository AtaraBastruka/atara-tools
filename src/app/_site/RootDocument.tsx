import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import { AppShell } from "@/components/shell/AppShell";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import type { Locale } from "@/i18n/locales";
import "../globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Runs before hydration so a stored manual theme override (see
// ThemeToggle.tsx) applies with no flash of the wrong theme. Falls back to
// the `prefers-color-scheme` CSS in globals.css when no override is stored.
const THEME_INIT_SCRIPT = `(function () {
  try {
    var stored = localStorage.getItem("theme");
    if (stored === "light" || stored === "dark") {
      document.documentElement.setAttribute("data-theme", stored);
    }
  } catch (e) {}
})();`;

/**
 * The <html> document every page renders into. Each locale has its own
 * root layout (app/(en)/layout.tsx, app/(es)/layout.tsx) that renders this
 * with its locale, which is what puts the right `lang` on <html> in the
 * static HTML, before any script runs.
 *
 * NOTE (analytics seam): if analytics is ever added, it belongs here as an
 * additional child in <body>, gated behind an explicit opt-in/env flag.
 * v1 intentionally ships with zero analytics and zero network calls.
 */
export function RootDocument({
  locale,
  children,
}: Readonly<{ locale: Locale; children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning is scoped to this one element's attributes
    // on purpose: THEME_INIT_SCRIPT below runs beforeInteractive and sets
    // data-theme on <html>, which the server never rendered. That is the
    // whole point — it prevents a flash of the wrong theme — so React's
    // mismatch warning here is noise, and it fires on every page once a
    // theme override is stored. It does not suppress anything inside
    // <body>; real mismatches in the app still surface.
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Script id="theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        <LocaleProvider locale={locale}>
          <AppShell locale={locale}>{children}</AppShell>
        </LocaleProvider>
      </body>
    </html>
  );
}
