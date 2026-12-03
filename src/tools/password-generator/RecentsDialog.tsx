"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { HINT_CLASS } from "@/components/ui/Field";
import { CheckIcon, CopyIcon } from "@/components/ui/icons";
import { useMessages } from "@/i18n/LocaleProvider";
import { passwordGeneratorMessages } from "./messages";

/**
 * Copy-only recents view (locked decision: no click-to-refill — see spec:
 * recents domain, "bare-values dialog/modal with no extra context"). Values
 * are only ever displayed and copied here; clearing and generating happen
 * outside this component (see Tool.tsx), which owns the underlying store.
 */
export function RecentsDialog({
  open,
  onClose,
  values,
  onClear,
}: {
  open: boolean;
  onClose: () => void;
  values: string[];
  onClear: () => void;
}) {
  const [copiedValue, setCopiedValue] = useState<string | null>(null);
  const t = useMessages(passwordGeneratorMessages);

  async function handleCopy(value: string) {
    await navigator.clipboard.writeText(value);
    setCopiedValue(value);
  }

  return (
    <Dialog open={open} onClose={onClose} title={t.recentsTitle}>
      <div className="flex flex-col gap-4">
        {values.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t.recentsEmpty}</p>
        ) : (
          <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
            {values.map((value, index) => (
              <li key={`${index}-${value}`} className="flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate rounded-default border border-border bg-surface px-3 py-2 font-mono text-sm">
                  {value}
                </code>
                <Button onClick={() => handleCopy(value)}>
                  {copiedValue === value ? <CheckIcon className="text-success" /> : <CopyIcon />}
                  {copiedValue === value ? t.copied : t.copy}
                </Button>
              </li>
            ))}
          </ul>
        )}

        <Button onClick={onClear} disabled={values.length === 0} className="self-start">
          {t.clearAll}
        </Button>

        <p className={HINT_CLASS}>{t.recentsNote}</p>
      </div>
    </Dialog>
  );
}
