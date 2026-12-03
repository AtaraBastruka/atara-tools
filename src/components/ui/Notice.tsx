import type { ReactNode } from "react";
import { AlertIcon, CheckIcon, InfoIcon } from "./icons";

export type NoticeTone = "error" | "warning" | "success" | "info";

// Literal class strings (not interpolated) so Tailwind sees them at build.
const TONE_CLASS: Record<NoticeTone, string> = {
  error: "text-danger",
  warning: "text-warning",
  success: "text-success",
  info: "text-muted-foreground",
};

const TONE_ICON: Record<NoticeTone, (props: { className?: string }) => ReactNode> = {
  error: AlertIcon,
  warning: AlertIcon,
  success: CheckIcon,
  info: InfoIcon,
};

/**
 * A one-line message about what just happened. Errors are announced
 * immediately (role="alert"); everything else politely (role="status").
 * The icon gives each tone a shape, so it never depends on colour alone.
 */
export function Notice({
  tone,
  children,
  className,
}: {
  tone: NoticeTone;
  children: ReactNode;
  className?: string;
}) {
  const Icon = TONE_ICON[tone];
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-2 text-sm ${TONE_CLASS[tone]} ${className ?? ""}`}
    >
      <Icon className="mt-0.5" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}
