"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { HINT_CLASS } from "@/components/ui/Field";
import { CheckIcon, CopyIcon, DownloadIcon } from "@/components/ui/icons";
import { Notice } from "@/components/ui/Notice";
import { RichMessage } from "@/components/ui/RichMessage";
import { useMessages } from "@/i18n/LocaleProvider";
import { cvMessages } from "../messages";

const CARD_CLASS = "flex flex-col gap-3 rounded-default border border-border p-4";

/**
 * "Save copy": the complete .json, or a copy for AI without the details
 * that identify the person (see ../copies.ts). The copy for AI can also go
 * straight to the clipboard, for pasting into a chat.
 */
export function SaveCopyDialog({
  open,
  onClose,
  onDownloadFull,
  onDownloadAi,
  onCopyAi,
}: {
  open: boolean;
  onClose: () => void;
  onDownloadFull: () => void;
  onDownloadAi: () => void;
  /** Rejects when the browser refuses the clipboard. */
  onCopyAi: () => Promise<void>;
}) {
  const t = useMessages(cvMessages).saveCopy;
  const id = useId();
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");

  async function handleCopy() {
    try {
      await onCopyAi();
      setCopy("copied");
    } catch {
      setCopy("failed");
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title={t.title} size="lg">
      <div className="flex flex-col gap-3">
        <section aria-labelledby={`${id}-full`} className={CARD_CLASS}>
          <div className="flex flex-col gap-1">
            <h3 id={`${id}-full`} className="text-sm font-semibold">
              {t.full}
            </h3>
            <p className={HINT_CLASS}>{t.fullHint}</p>
          </div>
          <Button onClick={onDownloadFull} className="self-start">
            <DownloadIcon />
            {t.downloadFull}
          </Button>
        </section>

        <section aria-labelledby={`${id}-ai`} className={CARD_CLASS}>
          <div className="flex flex-col gap-1">
            <h3 id={`${id}-ai`} className="text-sm font-semibold">
              {t.ai}
            </h3>
            <p className={HINT_CLASS}>{t.aiHint}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={onDownloadAi}>
              <DownloadIcon />
              {t.downloadAi}
            </Button>
            <Button onClick={handleCopy}>
              {copy === "copied" ? <CheckIcon className="text-success" /> : <CopyIcon />}
              {copy === "copied" ? t.copied : t.copyAi}
            </Button>
          </div>
          {copy === "failed" ? <Notice tone="error">{t.copyFailed}</Notice> : null}
          <p className={HINT_CLASS}>
            <RichMessage text={t.aiReturn} />
          </p>
        </section>

        <p className="sr-only" aria-live="polite">
          {copy === "copied" ? t.copiedAnnouncement : ""}
        </p>
      </div>
    </Dialog>
  );
}
