import type { Metadata } from "next";
import Link from "next/link";
import { geistMono, geistSans } from "./_site/fonts";
import { NotFoundContent } from "./_site/NotFoundPage";
import "./globals.css";

export const metadata: Metadata = {
  title: "Page not found · Página no encontrada — Atara Tools",
};

// Same pre-hydration theme override as RootDocument: this page bypasses
// every layout, so it has to apply a stored light/dark choice itself.
const THEME_INIT_SCRIPT = `(function () {
  try {
    var stored = localStorage.getItem("theme");
    if (stored === "light" || stored === "dark") {
      document.documentElement.setAttribute("data-theme", stored);
    }
  } catch (e) {}
})();`;

/**
 * The 404 for any URL that matches no route — and, in the static export,
 * the 404.html a host serves for every unknown address, unknown tool URLs
 * included. Each locale has its own root layout, so there is no single
 * layout to build this from (which is why next.config.ts enables
 * experimental.globalNotFound), and an unknown URL says nothing reliable
 * about which language its visitor reads. So it speaks both, each half
 * marked with its own `lang`, with the same header, type and tool links as
 * the in-site 404 (NotFoundPage).
 */
export default function GlobalNotFound() {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <header className="border-b border-border px-6">
          <div className="mx-auto flex max-w-7xl py-2.5">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center rounded-default text-lg font-semibold tracking-tight"
            >
              Atara Tools
            </Link>
          </div>
        </header>
        <main className="mx-auto grid w-full max-w-5xl flex-1 content-center gap-16 px-6 py-16 md:grid-cols-2 md:gap-12">
          <NotFoundContent locale="en" level={1} />
          <div lang="es">
            <NotFoundContent locale="es" level={2} />
          </div>
        </main>
      </body>
    </html>
  );
}
