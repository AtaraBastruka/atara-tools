import type { ButtonHTMLAttributes, ReactNode } from "react";

/**
 * A button that shows only an icon. The label is required and becomes both
 * the accessible name and the tooltip, so an icon-only control can never
 * ship without a name.
 */
export function IconButton({
  label,
  children,
  className,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label" | "title"> & {
  label: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex size-9 shrink-0 items-center justify-center rounded-default text-muted-foreground transition-colors hover:bg-surface hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-muted-foreground pointer-coarse:size-11 ${className ?? ""}`}
      {...props}
    >
      {children}
    </button>
  );
}
