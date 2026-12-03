import type { InputHTMLAttributes, ReactNode } from "react";

/**
 * A native checkbox in the accent colour, with its whole label as the hit
 * area — tall enough to tap on a touch screen even though the box is 16px.
 */
export function Checkbox({
  label,
  className,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: ReactNode }) {
  return (
    <label
      className={`inline-flex min-h-8 cursor-pointer items-center gap-2 text-sm has-disabled:cursor-not-allowed has-disabled:opacity-50 pointer-coarse:min-h-11 ${className ?? ""}`}
    >
      <input type="checkbox" className="size-4 shrink-0 accent-accent" {...props} />
      {label}
    </label>
  );
}
