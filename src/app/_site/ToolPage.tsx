import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ToolShell } from "@/components/shell/ToolShell";
import type { Locale } from "@/i18n/locales";
import { getAllSlugs, getToolBySlug, getToolComponent } from "@/lib/tools-registry";
import { localeAlternates } from "./metadata";

// `output: 'export'` requires generateStaticParams() to return at least one
// path, or the build fails outright (Next.js: "at least one route must be
// generated"). With an empty catalog, fall back to a single reserved
// placeholder slug. It can never collide with a real tool (registry slugs
// are plain kebab-case) and ToolPage resolves it to notFound(), same as
// any other unknown slug. This is Next.js's own documented workaround for
// a build-time-empty dynamic route under static export.
export function toolStaticParams() {
  const slugs = getAllSlugs();
  return slugs.length > 0 ? slugs.map((slug) => ({ slug })) : [{ slug: "__placeholder__" }];
}

/** The tool's own title and description, in the page's locale, with hreflang links. */
export function toolMetadata(locale: Locale, slug: string): Metadata {
  const entry = getToolBySlug(slug);
  if (!entry) return {};

  return {
    title: entry.manifest.title[locale],
    description: entry.manifest.description[locale],
    alternates: localeAlternates(locale, `/tools/${slug}`),
  };
}

export function ToolPage({ locale, slug }: { locale: Locale; slug: string }) {
  const entry = getToolBySlug(slug);
  const Tool = getToolComponent(slug);

  if (!entry || !Tool) {
    notFound();
  }

  return (
    <ToolShell
      title={entry.manifest.title[locale]}
      description={entry.manifest.description[locale]}
      layout={entry.manifest.layout}
    >
      {/*
        getToolComponent returns a component memoized once at module scope
        in the registry (see src/lib/tools-registry.ts) — it is never
        created fresh per render. This is also a Server Component with no
        hook state to reset, so the lint rule's "created during render"
        concern doesn't apply here. The tool reads the locale from
        LocaleProvider, which the root layout renders around every page.
      */}
      {/* eslint-disable-next-line react-hooks/static-components */}
      <Tool />
    </ToolShell>
  );
}
