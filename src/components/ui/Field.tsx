import type { ReactNode } from "react";

/**
 * Text inputs, textareas and selects. Invalid state comes from the
 * control's own aria-invalid, so marking a field invalid for assistive tech
 * and painting it red are the same act.
 */
export const INPUT_CLASS =
  "w-full min-h-9 rounded-default border border-input bg-background px-3 py-2 text-sm transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-accent focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-accent/30 aria-invalid:border-danger aria-invalid:focus-visible:ring-danger/30 disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:min-h-11";

/** Secondary text under a control or a heading. */
export const HINT_CLASS = "text-xs text-muted-foreground";

/**
 * A labelled control with an optional hint. The hint sits outside the
 * <label> on purpose: text inside a wrapping label becomes part of the
 * control's accessible name, so a screen reader would announce the whole
 * hint every time the field is focused.
 */
export function Field({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className ?? ""}`}>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">{label}</span>
        {children}
      </label>
      {hint ? <span className={HINT_CLASS}>{hint}</span> : null}
    </div>
  );
}
