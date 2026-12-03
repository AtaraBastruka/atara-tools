import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "sm" | "md";

// Literal class strings (not interpolated) so Tailwind sees them at build.
const BASE =
  "inline-flex items-center justify-center gap-2 rounded-default text-center text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:min-h-11";

const VARIANT: Record<ButtonVariant, string> = {
  // One per screen: the action the tool exists for. Text uses
  // accent-foreground, which flips to near-black on the dark theme's light
  // accent; white on it would be 2.5:1.
  primary:
    "bg-accent font-semibold text-accent-foreground shadow-xs hover:bg-accent-hover disabled:hover:bg-accent",
  secondary:
    "border border-border bg-background font-medium shadow-xs hover:border-input hover:bg-surface disabled:hover:border-border disabled:hover:bg-background",
  ghost: "font-medium hover:bg-surface disabled:hover:bg-transparent",
};

const SIZE: Record<ButtonSize, string> = {
  sm: "min-h-8 px-3 py-1",
  md: "min-h-9 px-4 py-1.5",
};

/** The class string behind <Button>, for an element that must look like one (a link, a label). */
export function buttonClass(variant: ButtonVariant = "secondary", size: ButtonSize = "md"): string {
  return `${BASE} ${VARIANT[variant]} ${SIZE[size]}`;
}

/**
 * The catalog's one button. `type` defaults to "button", so a button inside
 * a form never submits it by accident; pass type="submit" when it should.
 */
export function Button({
  variant = "secondary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return (
    <button
      type={type}
      className={`${buttonClass(variant, size)} ${className ?? ""}`}
      {...props}
    />
  );
}
