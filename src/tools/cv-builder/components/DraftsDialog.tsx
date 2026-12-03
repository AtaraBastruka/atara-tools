"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { HINT_CLASS } from "@/components/ui/Field";
import { PlusIcon } from "@/components/ui/icons";
import { Notice } from "@/components/ui/Notice";
import { useLocale } from "@/i18n/LocaleProvider";
import { cvMessages } from "../messages";
import type { DraftSummary } from "../storage";

/**
 * Every CV saved in this browser: the one open now first, then the rest,
 * most recently edited first. A draft is named after the person on it,
 * with its headline and language, so one CV per language or per job reads
 * apart without a rename step.
 *
 * Deleting asks first, inline, because a deleted draft can't be undone.
 * Focus moves to Cancel when the question appears, and back to "New CV"
 * once the row is gone, so it's never left on a removed button.
 */
export function DraftsDialog({
  open,
  onClose,
  current,
  currentBlank,
  others,
  onNew,
  onOpen,
  onDuplicate,
  onDelete,
}: {
  open: boolean;
  onClose: () => void;
  /** The draft being edited, summarised from the live CV. */
  current: DraftSummary;
  /** True when the open CV is empty, so nothing of it is saved. */
  currentBlank: boolean;
  others: readonly DraftSummary[];
  onNew: () => void;
  onOpen: (id: string) => void;
  onDuplicate: (id: string) => void;
  /** False if the browser refused. */
  onDelete: (id: string) => boolean;
}) {
  const locale = useLocale();
  const messages = cvMessages[locale];
  const t = messages.drafts;
  const baseId = useId();
  const newId = `${baseId}-new`;
  const cancelId = `${baseId}-cancel`;
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [status, setStatus] = useState<{ tone: "success" | "error"; message: string } | null>(null);
  const dates = useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }),
    [locale],
  );

  useEffect(() => {
    if (confirmingId) document.getElementById(cancelId)?.focus();
  }, [confirmingId, cancelId]);

  const nameOf = (draft: DraftSummary) => draft.fullName || t.untitled;

  function describe(draft: DraftSummary, isCurrent: boolean): string {
    if (isCurrent && currentBlank) return t.notSaved;
    const parts = draft.headline ? [draft.headline] : [];
    parts.push(t.inLanguage(messages.preview.languageNames[draft.language]));
    if (!isCurrent) parts.push(t.edited(dates.format(draft.updatedAt)));
    return parts.join(" · ");
  }

  function confirmDelete(draft: DraftSummary) {
    setConfirmingId(null);
    setStatus(
      onDelete(draft.id)
        ? { tone: "success", message: t.deleted(nameOf(draft)) }
        : { tone: "error", message: t.deleteFailed },
    );
    document.getElementById(newId)?.focus();
  }

  function cancelDelete() {
    const id = confirmingId;
    setConfirmingId(null);
    requestAnimationFrame(() => document.getElementById(`${baseId}-delete-${id}`)?.focus());
  }

  const rows = [{ draft: current, isCurrent: true }, ...others.map((draft) => ({ draft, isCurrent: false }))];

  return (
    <Dialog open={open} onClose={onClose} title={t.title} size="lg">
      <div className="flex flex-col gap-4">
        <p className={HINT_CLASS}>{t.intro}</p>
        <Button id={newId} onClick={onNew} className="self-start">
          <PlusIcon />
          {t.newCv}
        </Button>

        <ul className="flex flex-col gap-2">
          {rows.map(({ draft, isCurrent }) => {
            const name = nameOf(draft);
            const questionId = `${baseId}-question-${draft.id}`;
            return (
              <li
                key={draft.id}
                aria-current={isCurrent ? "true" : undefined}
                className={`flex flex-col gap-3 rounded-default border p-3 sm:flex-row sm:items-center sm:justify-between ${
                  isCurrent ? "border-accent bg-accent/5" : "border-border"
                }`}
              >
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium">
                    <span className="min-w-0 break-words">{name}</span>
                    {isCurrent ? (
                      <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">
                        {t.current}
                      </span>
                    ) : null}
                  </p>
                  <p className={`${HINT_CLASS} break-words`}>{describe(draft, isCurrent)}</p>
                </div>

                {confirmingId === draft.id ? (
                  <div role="group" aria-labelledby={questionId} className="flex flex-col gap-2 sm:max-w-64 sm:items-end">
                    <p id={questionId} className="text-sm sm:text-right">
                      {t.confirmDelete(name)}
                    </p>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => confirmDelete(draft)} className="text-danger">
                        {t.confirm}
                      </Button>
                      <Button id={cancelId} size="sm" variant="ghost" onClick={cancelDelete}>
                        {t.cancel}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {isCurrent ? null : (
                      <Button size="sm" aria-label={t.openLabel(name)} onClick={() => onOpen(draft.id)}>
                        {t.open}
                      </Button>
                    )}
                    {isCurrent && currentBlank ? null : (
                      <>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={t.duplicateLabel(name)}
                          onClick={() => onDuplicate(draft.id)}
                        >
                          {t.duplicate}
                        </Button>
                        <Button
                          id={`${baseId}-delete-${draft.id}`}
                          size="sm"
                          variant="ghost"
                          aria-label={t.deleteLabel(name)}
                          onClick={() => {
                            setStatus(null);
                            setConfirmingId(draft.id);
                          }}
                        >
                          {t.delete}
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        {status ? <Notice tone={status.tone}>{status.message}</Notice> : null}
      </div>
    </Dialog>
  );
}
