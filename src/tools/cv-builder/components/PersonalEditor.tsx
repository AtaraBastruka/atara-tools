"use client";

import { memo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useMessages } from "@/i18n/LocaleProvider";
import { cvMessages, type FieldText } from "../messages";
import type { PersonalInfo } from "../model";
import { PHOTO_ACCEPT, PhotoError, readPhoto } from "../photo";
import { Disclosure } from "./Disclosure";
import { useEditorActions } from "./editor-context";
import { BUTTON_CLASS, Field, INPUT_CLASS } from "./ui";

export const PERSONAL_CARD_ID = "personal";

/** Input behaviour per field. Labels, hints and placeholders come from ../messages.ts. */
const TEXT_FIELDS: ReadonlyArray<{
  key: Exclude<keyof PersonalInfo, "photo">;
  type?: string;
  inputMode?: "email" | "tel" | "url" | "text";
  autoComplete?: string;
  wide?: boolean;
}> = [
  { key: "fullName", autoComplete: "name", wide: true },
  { key: "headline", wide: true },
  { key: "email", type: "email", inputMode: "email", autoComplete: "email" },
  { key: "phone", type: "tel", inputMode: "tel", autoComplete: "tel" },
  { key: "location", autoComplete: "address-level2" },
  { key: "linkedin", inputMode: "url" },
  { key: "website", inputMode: "url", wide: true },
];

/**
 * Only rendered for designs that have a place for a photo. Designs without
 * one (ATS Classic) show no photo field at all rather than a disabled one:
 * an inert control reads as "something is broken" to anyone who skims past
 * the explanation. A photo added earlier is kept in the CV either way, so
 * switching back to a photo design brings it back.
 */
function PhotoField({ photo }: { photo: string | null }) {
  const t = useMessages(cvMessages).personal.photo;
  const { dispatch } = useEditorActions();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      dispatch({ type: "personal", patch: { photo: await readPhoto(file) } });
    } catch (caught) {
      setError(caught instanceof PhotoError ? t.errors[caught.code] : t.errors.unknown);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-start gap-4 rounded-default border border-dashed border-border p-3 sm:col-span-2">
      <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-foreground/5 text-foreground/40">
        {photo ? (
          // A local data URL thumbnail — next/image adds nothing for it.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt={t.alt} className="size-full object-cover" />
        ) : (
          <svg viewBox="0 0 24 24" className="size-8" fill="currentColor" aria-hidden="true">
            <circle cx="12" cy="8.5" r="4" />
            <path d="M4 20c.8-4 4-6 8-6s7.2 2 8 6z" />
          </svg>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div>
          <p className="text-sm font-medium">{t.label}</p>
          <p className="text-xs text-foreground/60">{t.hint}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={PHOTO_ACCEPT}
            onChange={handleFile}
            className="sr-only"
            tabIndex={-1}
            aria-label={t.choose}
          />
          <button type="button" className={BUTTON_CLASS} onClick={() => inputRef.current?.click()} disabled={busy}>
            {busy ? t.processing : photo ? t.change : t.add}
          </button>
          {photo ? (
            <button type="button" className={BUTTON_CLASS} onClick={() => dispatch({ type: "personal", patch: { photo: null } })}>
              {t.remove}
            </button>
          ) : null}
        </div>
        {error ? (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export const PersonalEditor = memo(function PersonalEditor({
  personal,
  expanded,
  supportsPhoto,
}: {
  personal: PersonalInfo;
  expanded: boolean;
  /** Whether the chosen design has a place for a photo. */
  supportsPhoto: boolean;
}) {
  const t = useMessages(cvMessages).personal;
  const { dispatch, toggle } = useEditorActions();
  const contact = [personal.email, personal.phone, personal.location].filter((value) => value.trim()).join(" · ");

  return (
    <section className="rounded-default border border-border bg-background">
      <Disclosure
        id={PERSONAL_CARD_ID}
        level={2}
        title={t.title}
        summary={
          personal.fullName.trim()
            ? [personal.fullName.trim(), contact].filter(Boolean).join(" · ")
            : supportsPhoto
              ? t.summaryWithPhoto
              : t.summary
        }
        expanded={expanded}
        onToggle={() => toggle(PERSONAL_CARD_ID)}
      >
        <div className="grid gap-4 p-4 sm:grid-cols-2">
          {TEXT_FIELDS.map((field) => {
            const text: FieldText = t.fields[field.key];
            return (
            <Field key={field.key} label={text.label} hint={text.hint} className={field.wide ? "sm:col-span-2" : undefined}>
              <input
                type={field.type ?? "text"}
                inputMode={field.inputMode}
                autoComplete={field.autoComplete ?? "off"}
                placeholder={text.placeholder}
                value={personal[field.key]}
                onChange={(event) => dispatch({ type: "personal", patch: { [field.key]: event.target.value } })}
                className={INPUT_CLASS}
              />
            </Field>
            );
          })}
          {supportsPhoto ? <PhotoField photo={personal.photo} /> : null}
        </div>
      </Disclosure>
    </section>
  );
});
