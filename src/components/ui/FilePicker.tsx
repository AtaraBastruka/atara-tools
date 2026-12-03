"use client";

import { useRef, type ReactNode } from "react";
import { Button, type ButtonSize, type ButtonVariant } from "./Button";
import { UploadIcon } from "./icons";

/**
 * A button that opens the file chooser. The real <input type="file"> stays
 * in the DOM (visually hidden, out of the tab order, with its own label) so
 * tests and assistive tech can still reach it; the visible button is what
 * people click.
 *
 * The input is reset after every pick, so choosing the same file twice
 * still reports it.
 */
export function FilePicker({
  accept,
  inputLabel,
  onFile,
  variant = "secondary",
  size = "md",
  icon = true,
  disabled,
  className,
  children,
}: {
  accept: string;
  /** Accessible name of the hidden file input. */
  inputLabel: string;
  onFile: (file: File) => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: boolean;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        aria-label={inputLabel}
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0] ?? null;
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
      <Button
        variant={variant}
        size={size}
        disabled={disabled}
        className={className}
        onClick={() => inputRef.current?.click()}
      >
        {icon ? <UploadIcon /> : null}
        {children}
      </Button>
    </>
  );
}
