"use client";

import { useId, useState } from "react";
import type { FormEvent } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { useMessages } from "@/i18n/LocaleProvider";
import { cvMessages } from "../messages";
import {
  PRESET_ORDER,
  PRESETS,
  type CvLanguage,
  type EntryFields,
  type PresetId,
  type SectionKind,
} from "../model";
import { Field, INPUT_CLASS, PRIMARY_BUTTON_CLASS } from "./ui";

const KINDS: readonly SectionKind[] = ["entries", "text", "items"];

const FIELD_KEYS: ReadonlyArray<keyof EntryFields> = ["subtitle", "location", "dates", "details"];

const DEFAULT_FIELDS: EntryFields = { subtitle: true, location: true, dates: true, details: true };

/**
 * Remounted on every open (it renders nothing while closed and its parent
 * keys it), so the form always starts fresh without resetting state in an
 * effect.
 */
export function AddSectionDialog({
  open,
  onClose,
  language,
  usedPresets,
  onAddPreset,
  onAddCustom,
}: {
  open: boolean;
  onClose: () => void;
  language: CvLanguage;
  usedPresets: ReadonlySet<PresetId>;
  onAddPreset: (preset: PresetId) => void;
  onAddCustom: (kind: SectionKind, title: string, fields: EntryFields) => void;
}) {
  const messages = useMessages(cvMessages);
  const t = messages.dialog;
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<SectionKind>("entries");
  const [fields, setFields] = useState<EntryFields>(DEFAULT_FIELDS);
  const [showError, setShowError] = useState(false);
  const formId = useId();
  const errorId = `${formId}-error`;

  const suggestions = PRESET_ORDER.filter((preset) => !usedPresets.has(preset));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) {
      setShowError(true);
      return;
    }
    onAddCustom(kind, title, fields);
  }

  return (
    <Dialog open={open} onClose={onClose} title={t.title} size="lg">
      <div className="flex flex-col gap-6">
        {suggestions.length ? (
          <section aria-labelledby={`${formId}-suggested`} className="flex flex-col gap-3">
            <h3 id={`${formId}-suggested`} className="text-sm font-semibold">
              {t.suggested}
            </h3>
            <ul className="grid gap-2 sm:grid-cols-2">
              {suggestions.map((presetId) => {
                const preset = PRESETS[presetId];
                return (
                  <li key={presetId}>
                    <button
                      type="button"
                      onClick={() => onAddPreset(presetId)}
                      className="flex h-full w-full flex-col gap-0.5 rounded-default border border-border p-3 text-left transition hover:border-accent hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      <span className="text-sm font-medium">{preset.titles[language]}</span>
                      <span className="text-xs text-foreground/60">{messages.presetBlurbs[presetId]}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 border-t border-border pt-5" aria-labelledby={`${formId}-custom`}>
          <div>
            <h3 id={`${formId}-custom`} className="text-sm font-semibold">
              {t.custom}
            </h3>
            <p className="text-xs text-foreground/60">{t.customHint}</p>
          </div>

          <Field label={messages.section.titleLabel}>
            <input
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setShowError(false);
              }}
              aria-invalid={showError}
              aria-describedby={showError ? errorId : undefined}
              placeholder={t.titlePlaceholder}
              className={`${INPUT_CLASS} ${showError ? "border-red-500" : ""}`}
            />
          </Field>
          {showError ? (
            <p id={errorId} role="alert" className="-mt-2 text-xs text-red-600 dark:text-red-400">
              {t.titleError}
            </p>
          ) : null}

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium">{t.kindLegend}</legend>
            {KINDS.map((option) => (
              <label
                key={option}
                className={`flex cursor-pointer gap-3 rounded-default border p-3 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
                  kind === option ? "border-accent bg-accent/5" : "border-border hover:bg-foreground/5"
                }`}
              >
                <input
                  type="radio"
                  name={`${formId}-kind`}
                  value={option}
                  checked={kind === option}
                  onChange={() => setKind(option)}
                  className="mt-0.5 size-4 accent-[var(--accent)]"
                />
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium">{t.kinds[option].label}</span>
                  <span className="text-xs text-foreground/60">{t.kinds[option].description}</span>
                </span>
              </label>
            ))}
          </fieldset>

          {kind === "entries" ? (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-medium">{t.fieldsLegend}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {FIELD_KEYS.map((key) => (
                  <label key={key} className="flex items-start gap-2 text-sm pointer-coarse:min-h-11">
                    <input
                      type="checkbox"
                      checked={fields[key]}
                      onChange={(event) => setFields((previous) => ({ ...previous, [key]: event.target.checked }))}
                      className="mt-0.5 size-4 accent-[var(--accent)]"
                    />
                    <span>
                      {t.fieldOptions[key].label} <span className="text-foreground/60">— {t.fieldOptions[key].hint}</span>
                    </span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-foreground/60">{t.fieldsLater}</p>
            </fieldset>
          ) : null}

          <button type="submit" className={`${PRIMARY_BUTTON_CLASS} self-start`}>
            {t.submit}
          </button>
        </form>
      </div>
    </Dialog>
  );
}
