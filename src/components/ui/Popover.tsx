"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

/**
 * A button that shows a panel of controls or links under it — the ARIA
 * disclosure pattern, not a menu: everything inside is an ordinary link or
 * button reached with Tab, so it works the same with every screen reader.
 *
 * Closes on Escape (focus returns to the button), on a click outside, and
 * when focus moves somewhere outside it. `children` receives `close`; pass
 * `true` to put focus back on the button, for a choice made inside the
 * panel that doesn't navigate away.
 */
export function Popover({
  trigger,
  triggerLabel,
  triggerClassName,
  className,
  panelClassName,
  children,
}: {
  trigger: ReactNode;
  /** Accessible name for a trigger whose visible content doesn't say it (an icon). */
  triggerLabel?: string;
  triggerClassName?: string;
  className?: string;
  panelClassName?: string;
  children: (close: (restoreFocus?: boolean) => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const triggerId = `${panelId}-trigger`;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function isOutside(target: EventTarget | null) {
      return !(target instanceof Node && wrapperRef.current?.contains(target));
    }
    function handlePointerDown(event: PointerEvent) {
      if (isOutside(event.target)) setOpen(false);
    }
    // focusin, not blur: a click on a link inside the panel can blur the
    // button with no new focus target (Safari doesn't focus links on
    // click), and closing then would swallow the click.
    function handleFocusIn(event: FocusEvent) {
      if (isOutside(event.target)) setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("focusin", handleFocusIn);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("focusin", handleFocusIn);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  // Looks the button up by id rather than through buttonRef: this function
  // is handed to children during render, where refs must not be read.
  function close(restoreFocus = false) {
    setOpen(false);
    if (restoreFocus) document.getElementById(triggerId)?.focus();
  }

  return (
    <div ref={wrapperRef} className={className}>
      <button
        ref={buttonRef}
        id={triggerId}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={triggerLabel}
        title={triggerLabel}
        onClick={() => setOpen((previous) => !previous)}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {open ? (
        <div id={panelId} className={panelClassName}>
          {children(close)}
        </div>
      ) : null}
    </div>
  );
}
