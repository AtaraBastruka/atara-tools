"use client";

import { useRef, useState, type ReactNode } from "react";
import { useMessages } from "@/i18n/LocaleProvider";
import { defineMessages } from "@/i18n/locales";

const messages = defineMessages({
  en: { label: "Show", edit: "Edit", preview: "Preview" },
  es: { label: "Mostrar", edit: "Editar", preview: "Vista previa" },
});

type Pane = "edit" | "preview";
const PANES: ReadonlyArray<Pane> = ["edit", "preview"];

/**
 * The layout of every tool that edits something next to a live preview of
 * the result (CV Builder, Markdown to PDF, Email Signature). Use it with
 * `layout: "wide"` in the tool's manifest.
 *
 * - `toolbar`: settings that shape the whole document and the actions on
 *   it (open, save, copy, download), in one panel above both panes.
 * - `editor` and `preview`: side by side on wide screens, where the
 *   preview stays in view (sticky) while the editor scrolls. On narrower
 *   screens one pane shows at a time, switched by an Edit / Preview
 *   control that stays pinned to the top while the editor scrolls.
 *
 * Both panes stay mounted when hidden, so a preview never loses its state
 * or reloads its frame when someone switches back and forth.
 */
export function Workspace({
  toolbar,
  editor,
  preview,
}: {
  toolbar?: ReactNode;
  editor: ReactNode;
  preview: ReactNode;
}) {
  const t = useMessages(messages);
  const [view, setView] = useState<Pane>("edit");
  const panesRef = useRef<HTMLDivElement>(null);

  function show(pane: Pane) {
    setView(pane);
    // Switching from far down a long form would otherwise land midway
    // through the other pane; start it at its top instead.
    const panes = panesRef.current;
    if (panes && panes.getBoundingClientRect().top < 0) panes.scrollIntoView?.({ block: "start" });
  }

  return (
    <div className="flex flex-col gap-5">
      {toolbar ? (
        <div className="flex flex-col gap-3 rounded-default border border-border p-3 sm:p-4">{toolbar}</div>
      ) : null}

      <div className="sticky top-0 z-20 -my-2 bg-background py-2 lg:hidden">
        <div
          role="group"
          aria-label={t.label}
          className="grid grid-cols-2 gap-1 rounded-default border border-input bg-background p-1"
        >
          {PANES.map((pane) => (
            <button
              key={pane}
              type="button"
              aria-pressed={view === pane}
              onClick={() => show(pane)}
              className={`min-h-9 rounded-[calc(var(--radius)-2px)] text-sm font-medium transition-colors pointer-coarse:min-h-11 ${
                view === pane
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:bg-surface hover:text-foreground"
              }`}
            >
              {pane === "edit" ? t.edit : t.preview}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={panesRef}
        className="grid scroll-mt-16 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,7fr)_minmax(0,6fr)]"
      >
        <div className={`${view === "edit" ? "block" : "hidden"} min-w-0 lg:block`}>{editor}</div>
        <div className={`${view === "preview" ? "block" : "hidden"} min-w-0 lg:block`}>
          <div className="flex flex-col gap-3 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto lg:overscroll-contain">
            {preview}
          </div>
        </div>
      </div>
    </div>
  );
}
