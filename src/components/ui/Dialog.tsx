"use client";

import { useEffect, useId, useRef } from "react";
import { useMessages } from "@/i18n/LocaleProvider";
import { defineMessages } from "@/i18n/locales";
import { Button } from "./Button";

const messages = defineMessages({
  en: { close: "Close", closeLabel: "Close dialog" },
  es: { close: "Cerrar", closeLabel: "Cerrar el diálogo" },
});

/**
 * Minimal accessible modal dialog primitive: `role="dialog"` + `aria-modal`,
 * renders nothing while closed, moves focus into itself on open and
 * restores the previously focused element on close, keeps Tab and
 * Shift+Tab cycling inside itself, stops the page behind it from
 * scrolling, and closes on Escape or a backdrop click. Deliberately not built on the native `<dialog>`
 * element's `showModal()`/`close()` — those aren't implemented by this
 * project's jsdom test environment, which would make it untestable.
 * Generic on purpose: recents-specific content and copy live in
 * `RecentsDialog`, not here.
 */
// Literal class strings (not interpolated) so Tailwind sees them at build.
const SIZE_CLASS = {
  md: "max-w-md",
  lg: "max-w-xl",
} as const;

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Keeps Tab inside `container`: past the last control it wraps to the first, and back. */
function trapTab(event: KeyboardEvent, container: HTMLElement) {
  const focusable = [...container.querySelectorAll<HTMLElement>(FOCUSABLE)];
  if (focusable.length === 0) {
    event.preventDefault();
    container.focus();
    return;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;
  const outside = !container.contains(active);

  if (event.shiftKey && (active === first || active === container || outside)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || outside)) {
    event.preventDefault();
    first.focus();
  }
}

export function Dialog({
  open,
  onClose,
  title,
  size = "md",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  size?: keyof typeof SIZE_CLASS;
  children: React.ReactNode;
}) {
  const t = useMessages(messages);
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();

    return () => {
      previouslyFocused.current?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      else if (event.key === "Tab" && dialogRef.current) trapTab(event, dialogRef.current);
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        // Capped to the viewport and scrollable, so a tall dialog on a small
        // phone never pushes its own Close button off-screen.
        className={`flex max-h-[calc(100dvh-2rem)] w-full ${SIZE_CLASS[size]} flex-col gap-4 overflow-y-auto overscroll-contain rounded-default border border-border bg-background p-6 text-foreground shadow-xl outline-none`}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          <Button size="sm" onClick={onClose} aria-label={t.closeLabel}>
            {t.close}
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}
