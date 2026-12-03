import type { Metadata } from "next";
import Link from "next/link";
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
 * The 404 for any URL that matches no route. Each locale has its own root
 * layout, so there is no single layout to build this from (which is why
 * next.config.ts enables experimental.globalNotFound), and an unknown URL
 * says nothing reliable about which language its visitor reads. So it
 * speaks both, each half marked with its own `lang`.
 */
export default function GlobalNotFound() {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col items-center justify-center gap-10 px-6 py-16 text-center">
        <p className="text-lg font-semibold tracking-tight">Atara Tools</p>
        <div className="flex flex-col gap-8 sm:flex-row sm:gap-16">
          <section className="flex flex-col items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
            <p className="text-sm text-foreground/70">This page doesn’t exist.</p>
            <Link href="/" className="rounded-default border border-border px-4 py-2 text-sm transition hover:border-accent">
              Go to the catalog
            </Link>
          </section>
          <section lang="es" className="flex flex-col items-center gap-3">
            <h2 className="text-2xl font-semibold tracking-tight">Página no encontrada</h2>
            <p className="text-sm text-foreground/70">Esta página no existe.</p>
            <Link href="/es" className="rounded-default border border-border px-4 py-2 text-sm transition hover:border-accent">
              Ir al catálogo
            </Link>
          </section>
        </div>
      </body>
    </html>
  );
}
