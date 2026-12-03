"use client";

import { useEffect, useRef, useState, type DragEvent as ReactDragEvent, type ReactNode } from "react";
import { useMessages } from "@/i18n/LocaleProvider";
import { defineMessages } from "@/i18n/locales";
import { HINT_CLASS } from "./Field";
import { UploadIcon } from "./icons";

const messages = defineMessages({
  en: { overlay: "Drop to open", hint: "or drop the file here" },
  es: { overlay: "Suelta para abrir", hint: "o suelta el archivo aquí" },
});

/**
 * Whether a file fits an `<input accept>` list: extensions (".md"), exact
 * types ("image/png") or wildcards ("image/*").
 */
export function matchesAccept(file: File, accept: string): boolean {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean)
    .some((token) => {
      if (token.startsWith(".")) return name.endsWith(token);
      if (token.endsWith("/*")) return type.startsWith(token.slice(0, -1));
      return type === token;
    });
}

function carriesFiles(event: ReactDragEvent | DragEvent): boolean {
  return Array.from(event.dataTransfer?.types ?? []).includes("Files");
}

/**
 * Makes an area accept a dropped file, as a shortcut beside the tool's
 * FilePicker (which stays the way in for keyboards and touch screens).
 * While a file is dragged over it, an overlay says what dropping will do.
 *
 * Only file drags are handled: dragging text into a field inside the zone
 * works as usual. A file that doesn't fit `accept` goes to `onReject`, so
 * the tool can say so the same way it reports an unreadable file.
 */
export function DropZone({
  accept,
  onFile,
  onReject,
  label,
  className,
  children,
}: {
  accept: string;
  onFile: (file: File) => void;
  onReject?: (file: File) => void;
  /** What dropping does, when "Drop to open" isn't it (e.g. "Drop to use as the logo"). */
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  const t = useMessages(messages);
  const [dragging, setDragging] = useState(false);
  // dragenter/dragleave fire for every child crossed; count to know when
  // the drag has really left the zone.
  const depth = useRef(0);

  // A file dropped just outside the zone would make the browser open it in
  // place of the page, throwing away unsaved work. While a zone is on
  // screen, a stray file drop does nothing instead.
  useEffect(() => {
    function ignoreStrayDrop(event: DragEvent) {
      if (carriesFiles(event)) event.preventDefault();
    }
    window.addEventListener("dragover", ignoreStrayDrop);
    window.addEventListener("drop", ignoreStrayDrop);
    return () => {
      window.removeEventListener("dragover", ignoreStrayDrop);
      window.removeEventListener("drop", ignoreStrayDrop);
    };
  }, []);

  return (
    <div
      className={`relative ${className ?? ""}`}
      onDragEnter={(event) => {
        if (!carriesFiles(event)) return;
        event.preventDefault();
        depth.current += 1;
        setDragging(true);
      }}
      onDragOver={(event) => {
        if (!carriesFiles(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
      }}
      onDragLeave={(event) => {
        if (!carriesFiles(event)) return;
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) setDragging(false);
      }}
      onDrop={(event) => {
        if (!carriesFiles(event)) return;
        event.preventDefault();
        depth.current = 0;
        setDragging(false);
        const file = event.dataTransfer.files[0];
        if (!file) return;
        if (matchesAccept(file, accept)) onFile(file);
        else onReject?.(file);
      }}
    >
      {children}
      {dragging ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 rounded-default border-2 border-dashed border-accent bg-background/95"
        >
          {/* Sticky, so the label stays in view over a zone taller than the screen. */}
          <div className="sticky top-[40vh] flex justify-center p-6">
            <span className="inline-flex items-center gap-2 rounded-default bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground shadow-lg">
              <UploadIcon />
              {label ?? t.overlay}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/**
 * The empty state of a tool that starts from a file: what to do, the
 * button that opens the file chooser, and the hint that dropping works too.
 */
export function DropPrompt({ message, children }: { message: string; children: ReactNode }) {
  const t = useMessages(messages);
  return (
    <div className="flex flex-col items-center gap-4 rounded-default border-2 border-dashed border-border px-6 py-12 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-surface text-muted-foreground">
        <UploadIcon className="size-5" />
      </span>
      <p className="max-w-md text-sm text-muted-foreground">{message}</p>
      <div className="flex flex-col items-center gap-1.5">
        {children}
        <span className={`${HINT_CLASS} pointer-coarse:hidden`}>{t.hint}</span>
      </div>
    </div>
  );
}
