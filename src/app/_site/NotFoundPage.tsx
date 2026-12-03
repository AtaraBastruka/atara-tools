import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { localePath, type Locale } from "@/i18n/locales";
import { getCategoryGroups } from "@/lib/tools-registry";
import { siteMessages } from "./messages";

/**
 * What a 404 says, in one language: the page isn't here, the way back to
 * the catalog, and every tool one click away — a mistyped or outdated tool
 * link is the likeliest way to arrive. `level` is the heading level, so
 * the bilingual global 404 can put its second language under the first.
 */
export function NotFoundContent({ locale, level = 1 }: { locale: Locale; level?: 1 | 2 }) {
  const t = siteMessages[locale];
  const tools = getCategoryGroups().flatMap((group) => group.tools);
  const Heading = level === 1 ? "h1" : "h2";
  const Subheading = level === 1 ? "h2" : "h3";
  const toolsHeadingId = `not-found-tools-${locale}`;

  return (
    <div className="flex flex-col items-center gap-10 text-center">
      <div className="flex max-w-md flex-col items-center gap-3">
        <p className="font-mono text-sm text-muted-foreground">404</p>
        <Heading className="text-2xl font-semibold tracking-tight">{t.notFoundTitle}</Heading>
        <p className="text-sm text-muted-foreground">{t.notFoundBody}</p>
        <Link href={localePath(locale, "/")} className={`${buttonClass("primary")} mt-2`}>
          {t.notFoundCta}
        </Link>
      </div>
      <section aria-labelledby={toolsHeadingId} className="flex max-w-2xl flex-col items-center gap-3">
        <Subheading id={toolsHeadingId} className="text-sm font-medium text-muted-foreground">
          {t.notFoundTools}
        </Subheading>
        <ul className="flex flex-wrap justify-center gap-2">
          {tools.map(({ manifest }) => (
            <li key={manifest.slug}>
              <Link href={localePath(locale, `/tools/${manifest.slug}`)} className={buttonClass("secondary", "sm")}>
                {manifest.title[locale]}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/**
 * The 404 inside the site, in the page's language, with the header, tools
 * menu and footer still around it. This renders wherever Next.js serves
 * not-found inside a locale (the dev server, and any notFound() at
 * runtime); the static export's single 404.html is app/global-not-found.tsx,
 * which can't know the language and so speaks both.
 */
export function NotFoundPage({ locale }: { locale: Locale }) {
  return (
    <div className="flex flex-1 flex-col items-center px-6 py-20">
      <NotFoundContent locale={locale} />
    </div>
  );
}
