/**
 * Small presentational pieces shared by the CV builder's editor: class
 * strings that match the rest of the catalog, a labelled Field, an
 * icon-only button that always has an accessible name, and inline SVG
 * icons (no icon library — this tool ships no runtime dependency).
 */

import type { ButtonHTMLAttributes, ReactNode } from "react";

export const INPUT_CLASS =
  "w-full rounded-default border border-border bg-background px-3 py-2 text-sm outline-none transition placeholder:text-foreground/40 focus:border-accent focus-visible:ring-2 focus-visible:ring-accent/25 disabled:opacity-50";

export const BUTTON_CLASS =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-default border border-border px-3 py-1.5 text-sm font-medium transition hover:border-accent hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-border disabled:hover:bg-transparent pointer-coarse:min-h-11";

// `text-background` rather than `text-white`: the dark theme's accent is a
// light blue, and white on it falls well short of 4.5:1.
export const PRIMARY_BUTTON_CLASS =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-default bg-accent px-4 py-1.5 text-sm font-semibold text-background transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:min-h-11";

export function Field({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  // The hint sits outside the <label> on purpose: text inside a wrapping
  // label becomes part of the control's accessible name, so a screen
  // reader would announce the whole hint every time the field is focused.
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className ?? ""}`}>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">{label}</span>
        {children}
      </label>
      {hint ? <span className="text-xs text-foreground/60">{hint}</span> : null}
    </div>
  );
}

/**
 * Renders a message string with its `**button names**` in bold. Keeps the
 * emphasis inside the translated sentence, so each language can put the
 * button name wherever its word order needs it.
 */
const BOLD_MARKER = /\*\*(.+?)\*\*/;

export function RichMessage({ text }: { text: string }) {
  return text.split(BOLD_MARKER).map((part, index) =>
    index % 2 === 1 ? (
      <strong key={index} className="font-medium">
        {part}
      </strong>
    ) : (
      part
    ),
  );
}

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
      className={`inline-flex size-9 shrink-0 items-center justify-center rounded-default text-foreground/70 transition hover:bg-foreground/10 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent pointer-coarse:size-11 ${className ?? ""}`}
      {...props}
    >
      {children}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Icons — 24-unit grid, stroked, decorative (the button carries the label).
// ---------------------------------------------------------------------------

function Icon({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`size-4 shrink-0 ${className ?? ""}`}
    >
      {children}
    </svg>
  );
}

type IconProps = { className?: string };

export const ChevronIcon = ({ className }: IconProps) => (
  <Icon className={className}>
    <path d="m6 9 6 6 6-6" />
  </Icon>
);
export const ArrowUpIcon = ({ className }: IconProps) => (
  <Icon className={className}>
    <path d="M12 19V5M5 12l7-7 7 7" />
  </Icon>
);
export const ArrowDownIcon = ({ className }: IconProps) => (
  <Icon className={className}>
    <path d="M12 5v14M19 12l-7 7-7-7" />
  </Icon>
);
export const EyeIcon = ({ className }: IconProps) => (
  <Icon className={className}>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
  </Icon>
);
export const EyeOffIcon = ({ className }: IconProps) => (
  <Icon className={className}>
    <path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.4 0 10 7 10 7a18.6 18.6 0 0 1-2.2 3.2M6.6 6.6C3.7 8.5 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2M2 2l20 20" />
  </Icon>
);
export const TrashIcon = ({ className }: IconProps) => (
  <Icon className={className}>
    <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />
  </Icon>
);
export const PlusIcon = ({ className }: IconProps) => (
  <Icon className={className}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);
export const BoldIcon = ({ className }: IconProps) => (
  <Icon className={className}>
    <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" />
  </Icon>
);
export const ItalicIcon = ({ className }: IconProps) => (
  <Icon className={className}>
    <path d="M14 5h-4M14 19h-4M14 5l-4 14" />
  </Icon>
);
export const ListIcon = ({ className }: IconProps) => (
  <Icon className={className}>
    <path d="M9 6h11M9 12h11M9 18h11" />
    <circle cx="4.5" cy="6" r="1" fill="currentColor" />
    <circle cx="4.5" cy="12" r="1" fill="currentColor" />
    <circle cx="4.5" cy="18" r="1" fill="currentColor" />
  </Icon>
);
export const LinkIcon = ({ className }: IconProps) => (
  <Icon className={className}>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1" />
  </Icon>
);
export const DownloadIcon = ({ className }: IconProps) => (
  <Icon className={className}>
    <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
  </Icon>
);
export const UploadIcon = ({ className }: IconProps) => (
  <Icon className={className}>
    <path d="M12 20V9M7 14l5-5 5 5M5 4h14" />
  </Icon>
);
export const FileIcon = ({ className }: IconProps) => (
  <Icon className={className}>
    <path d="M14 3H6v18h12V7zM14 3v4h4M9 13h6M9 17h6" />
  </Icon>
);
export const ResetIcon = ({ className }: IconProps) => (
  <Icon className={className}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />
  </Icon>
);
export const CloseIcon = ({ className }: IconProps) => (
  <Icon className={className}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Icon>
);
