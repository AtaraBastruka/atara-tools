"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId } from "react";
import { ChevronIcon, GridIcon } from "@/components/ui/icons";
import { Popover } from "@/components/ui/Popover";
import { useMessages } from "@/i18n/LocaleProvider";
import { splitLocalePath } from "@/i18n/locales";
import { shellMessages } from "./messages";

/** Plain, already-localized data, so the registry and the tools' code stay on the server. */
export interface ToolsMenuGroup {
  label: string;
  tools: ReadonlyArray<{ slug: string; title: string; href: string }>;
}

/**
 * Every tool, by category, from any page — so moving between tools doesn't
 * mean going back to the catalog first. The page you are on is marked.
 *
 * On a phone the panel spans the header (it is positioned against the
 * header's <nav>, which is `relative`); from `sm` up it drops down under
 * the button.
 */
export function ToolsMenu({ groups }: { groups: ReadonlyArray<ToolsMenuGroup> }) {
  const t = useMessages(shellMessages);
  const headingId = useId();
  // usePathname() is null outside the App Router (unit tests).
  const { path } = splitLocalePath(usePathname() ?? "/");

  return (
    <Popover
      className="sm:relative"
      trigger={
        <>
          <GridIcon />
          <span className="max-sm:sr-only">{t.tools}</span>
          <ChevronIcon className="-mr-0.5 text-muted-foreground max-sm:hidden" />
        </>
      }
      triggerClassName="inline-flex h-[34px] items-center gap-2 rounded-default px-2.5 text-sm font-medium transition-colors hover:bg-surface aria-expanded:bg-surface pointer-coarse:h-[50px] max-sm:w-[34px] max-sm:justify-center max-sm:pointer-coarse:w-[50px]"
      panelClassName="absolute inset-x-0 top-full z-40 mt-1 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-default border border-border bg-background p-3 shadow-lg sm:inset-x-auto sm:left-0 sm:mt-2 sm:w-[36rem]"
    >
      {(close) => (
        <div className="grid gap-4 sm:grid-cols-3">
          {groups.map((group, index) => (
            <div key={group.label} role="group" aria-labelledby={`${headingId}-${index}`}>
              <p id={`${headingId}-${index}`} className="px-2 pb-1 text-xs font-medium text-muted-foreground">
                {group.label}
              </p>
              <ul className="flex flex-col">
                {group.tools.map((tool) => {
                  const current = path === `/tools/${tool.slug}`;
                  return (
                    <li key={tool.slug}>
                      <Link
                        href={tool.href}
                        aria-current={current ? "page" : undefined}
                        onClick={() => close()}
                        className="flex min-h-9 items-center rounded-[calc(var(--radius)-2px)] px-2 text-sm transition-colors hover:bg-surface aria-[current=page]:bg-surface aria-[current=page]:font-semibold pointer-coarse:min-h-11"
                      >
                        {tool.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </Popover>
  );
}
