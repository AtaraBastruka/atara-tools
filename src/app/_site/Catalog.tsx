"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { INPUT_CLASS } from "@/components/ui/Field";
import { SearchIcon } from "@/components/ui/icons";
import { useMessages } from "@/i18n/LocaleProvider";
import { matchesQuery } from "@/lib/search";
import { siteMessages } from "./messages";

export interface CatalogTool {
  slug: string;
  href: string;
  title: string;
  description: string;
  /** Titles, descriptions and category in every language, folded by normalizeForSearch. */
  searchText: string;
}

export interface CatalogGroup {
  category: string;
  label: string;
  tools: ReadonlyArray<CatalogTool>;
}

/**
 * The tool catalog with a search field over it. Matching covers every
 * language, so someone who knows a tool by its English name finds it on
 * the Spanish page too; results show in the page's language.
 */
export function Catalog({ groups }: { groups: ReadonlyArray<CatalogGroup> }) {
  const t = useMessages(siteMessages);
  const [query, setQuery] = useState("");
  const inputId = useId();
  const searching = query.trim().length > 0;

  const visible = groups
    .map((group) => ({ ...group, tools: group.tools.filter((tool) => matchesQuery(tool.searchText, query)) }))
    .filter((group) => group.tools.length > 0);
  const count = visible.reduce((total, group) => total + group.tools.length, 0);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-10">
      <div role="search" className="mx-auto w-full max-w-md">
        <label htmlFor={inputId} className="sr-only">
          {t.searchLabel}
        </label>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            id={inputId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.searchPlaceholder}
            autoComplete="off"
            spellCheck={false}
            className={`${INPUT_CLASS} pl-9`}
          />
        </div>
        {/* Announces the result count as you type; silent until you do. */}
        <p role="status" className="sr-only">
          {searching ? t.searchResults(count) : ""}
        </p>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-3 text-center">
          <p className="text-sm text-muted-foreground">{t.searchEmpty(query.trim())}</p>
          <Button onClick={() => setQuery("")}>{t.searchClear}</Button>
        </div>
      ) : (
        visible.map((group) => (
          <section key={group.category} className="flex flex-col gap-4">
            <h2 className="text-lg font-medium tracking-tight">{group.label}</h2>
            <ul className="grid gap-4 sm:grid-cols-2">
              {group.tools.map((tool) => (
                <li key={tool.slug}>
                  <Link
                    href={tool.href}
                    className="block h-full rounded-default border border-border bg-background p-4 shadow-xs transition-[border-color,box-shadow] hover:border-input hover:shadow-sm"
                  >
                    <h3 className="font-medium">{tool.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{tool.description}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
