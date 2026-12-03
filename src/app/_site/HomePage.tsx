import { LOCALES, localePath, type Locale } from "@/i18n/locales";
import { normalizeForSearch } from "@/lib/search";
import { getCategoryGroups } from "@/lib/tools-registry";
import { Catalog, type CatalogGroup } from "./Catalog";
import { siteMessages } from "./messages";

export function HomePage({ locale }: { locale: Locale }) {
  const t = siteMessages[locale];

  // Plain, localized data for the client-side catalog: the registry (and
  // every tool's loader) stays on the server.
  const groups: CatalogGroup[] = getCategoryGroups().map((group) => ({
    category: group.category,
    label: group.label[locale],
    tools: group.tools.map(({ manifest }) => ({
      slug: manifest.slug,
      href: localePath(locale, `/tools/${manifest.slug}`),
      title: manifest.title[locale],
      description: manifest.description[locale],
      searchText: normalizeForSearch(
        LOCALES.flatMap((each) => [manifest.title[each], manifest.description[each], group.label[each]]).join(" "),
      ),
    })),
  }));

  return (
    <div className="flex flex-1 flex-col gap-10 px-6 py-16">
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Atara Tools</h1>
        {/*
          The privacy promise lives in one place: the footer in AppShell.
          It renders on every route, including a tool someone opens from a
          shared link, so repeating it here only made the same claim twice
          on one screen.
        */}
        <p className="max-w-md text-base text-muted-foreground">{t.tagline}</p>
      </div>

      {groups.length === 0 ? (
        <p className="text-center text-sm text-muted-foreground">{t.catalogEmpty}</p>
      ) : (
        <Catalog groups={groups} />
      )}
    </div>
  );
}
