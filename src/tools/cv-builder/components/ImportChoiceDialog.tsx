"use client";

import { useId } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { HINT_CLASS } from "@/components/ui/Field";
import { useMessages } from "@/i18n/LocaleProvider";
import { cvMessages } from "../messages";

const OPTION_CLASS =
  "flex w-full flex-col gap-0.5 rounded-default border border-border p-3 text-left transition-colors hover:border-input hover:bg-surface";

/**
 * Asked when a file is opened while a CV with content is open: add the
 * file as another draft, or put it in place of this one (with Undo).
 * Opening into an empty CV doesn't ask, as there's nothing to lose.
 */
export function ImportChoiceDialog({
  fileName,
  currentName,
  onClose,
  onOpenAsNew,
  onReplace,
}: {
  /** The file waiting to be opened; null keeps the dialog closed. */
  fileName: string | null;
  currentName: string;
  onClose: () => void;
  onOpenAsNew: () => void;
  onReplace: () => void;
}) {
  const t = useMessages(cvMessages).importChoice;
  const id = useId();

  const option = (key: string, label: string, hint: string, onClick: () => void) => (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-labelledby={`${id}-${key}`}
        aria-describedby={`${id}-${key}-hint`}
        className={OPTION_CLASS}
      >
        <span id={`${id}-${key}`} className="text-sm font-medium">
          {label}
        </span>
        <span id={`${id}-${key}-hint`} className={HINT_CLASS}>
          {hint}
        </span>
      </button>
    </li>
  );

  return (
    <Dialog open={fileName !== null} onClose={onClose} title={t.title(fileName ?? "")}>
      <ul className="flex flex-col gap-2">
        {option("new", t.asNew, t.asNewHint(currentName), onOpenAsNew)}
        {option("replace", t.replace(currentName), t.replaceHint, onReplace)}
      </ul>
    </Dialog>
  );
}
