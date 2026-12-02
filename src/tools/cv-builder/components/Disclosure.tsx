"use client";

import type { ReactNode } from "react";
import { ChevronIcon } from "./ui";

/**
 * A collapsible card following the ARIA accordion pattern: a heading that
 * wraps one button with aria-expanded/aria-controls. Action buttons
 * (reorder, hide, remove) sit beside the heading, never inside its button
 * — nested interactive controls are unreachable for many assistive tools.
 */
export function Disclosure({
  id,
  level,
  title,
  summary,
  expanded,
  onToggle,
  actions,
  badge,
  muted = false,
  children,
}: {
  id: string;
  level: 2 | 3 | 4;
  title: string;
  summary?: string;
  expanded: boolean;
  onToggle: () => void;
  actions?: ReactNode;
  badge?: ReactNode;
  muted?: boolean;
  children: ReactNode;
}) {
  const Heading = `h${level}` as const;
  const bodyId = `${id}-body`;

  return (
    <div className={muted ? "opacity-70" : undefined}>
      <div className="flex items-center gap-1 p-1.5">
        <Heading className="min-w-0 flex-1">
          <button
            type="button"
            id={`${id}-toggle`}
            aria-expanded={expanded}
            aria-controls={bodyId}
            onClick={onToggle}
            className="flex w-full min-w-0 items-center gap-2.5 rounded-default px-2 py-1.5 text-left transition hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent pointer-coarse:py-2.5"
          >
            <ChevronIcon
              className={`text-foreground/50 transition-transform duration-200 motion-reduce:transition-none ${expanded ? "" : "-rotate-90"}`}
            />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-semibold">{title}</span>
              {summary ? <span className="truncate text-xs font-normal text-foreground/60">{summary}</span> : null}
            </span>
            {badge}
          </button>
        </Heading>
        {actions ? <div className="flex shrink-0 items-center">{actions}</div> : null}
      </div>
      {expanded ? (
        <div id={bodyId} className="border-t border-border">
          {children}
        </div>
      ) : null}
    </div>
  );
}
