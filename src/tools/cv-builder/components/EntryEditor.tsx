"use client";

import { memo, useCallback, useId } from "react";
import { useLocale } from "@/i18n/LocaleProvider";
import { cvLanguageFor, formatDateRange } from "../i18n";
import { cvMessages, type EntryLabels } from "../messages";
import type { Entry, EntryFields, YearMonth } from "../model";
import { Disclosure } from "./Disclosure";
import { useEditorActions } from "./editor-context";
import { RichTextField } from "./RichTextField";
import { Field, INPUT_CLASS } from "@/components/ui/Field";
import { IconButton } from "@/components/ui/IconButton";
import { ArrowDownIcon, ArrowUpIcon, TrashIcon } from "@/components/ui/icons";

function YearMonthField({
  legend,
  value,
  onChange,
  disabled = false,
}: {
  legend: string;
  value: YearMonth;
  onChange: (value: YearMonth) => void;
  disabled?: boolean;
}) {
  const t = cvMessages[useLocale()];
  return (
    <fieldset className="flex min-w-0 flex-col gap-1.5" disabled={disabled}>
      <legend className="mb-1.5 text-sm font-medium">{legend}</legend>
      <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-2">
        <select
          aria-label={t.entry.monthOf(legend)}
          value={value.month ?? ""}
          onChange={(event) => onChange({ ...value, month: event.target.value ? Number(event.target.value) : null })}
          className={INPUT_CLASS}
        >
          <option value="">{t.entry.month}</option>
          {t.months.map((month, index) => (
            <option key={month} value={index + 1}>
              {month}
            </option>
          ))}
        </select>
        <input
          aria-label={t.entry.yearOf(legend)}
          inputMode="numeric"
          maxLength={4}
          placeholder={t.entry.year}
          value={value.year}
          onChange={(event) => onChange({ ...value, year: event.target.value.replace(/\D/g, "").slice(0, 4) })}
          className={INPUT_CLASS}
        />
      </div>
    </fieldset>
  );
}

export const EntryEditor = memo(function EntryEditor({
  sectionId,
  entry,
  fields,
  labels,
  expanded,
  autoFocus,
  isFirst,
  isLast,
}: {
  sectionId: string;
  entry: Entry;
  fields: EntryFields;
  labels: EntryLabels;
  expanded: boolean;
  autoFocus: boolean;
  isFirst: boolean;
  isLast: boolean;
}) {
  const locale = useLocale();
  const t = cvMessages[locale];
  const { dispatch, toggle, announce, focusLater } = useEditorActions();
  const currentId = useId();
  const entryId = entry.id;

  const update = useCallback(
    (patch: Partial<Omit<Entry, "id">>) => dispatch({ type: "entry/update", sectionId, entryId, patch }),
    [dispatch, sectionId, entryId],
  );
  const setDetails = useCallback((details: string) => update({ details }), [update]);

  const title = entry.title.trim() || t.entry.untitled(labels.noun);
  // Dates in the card summary are editor text, so they follow the editor's language.
  const summary = [
    fields.subtitle ? entry.subtitle.trim() : "",
    fields.dates ? formatDateRange(entry, cvLanguageFor(locale)) : "",
  ]
    .filter(Boolean)
    .join(" · ");

  function move(delta: -1 | 1) {
    dispatch({ type: "entry/move", sectionId, entryId, delta });
    announce(t.card.moved(title, delta < 0));
    focusLater(`${entryId}-${delta < 0 ? "up" : "down"}`);
  }

  return (
    <li className="rounded-default border border-border bg-surface/60">
      <Disclosure
        id={entryId}
        level={4}
        title={title}
        summary={summary || undefined}
        expanded={expanded}
        onToggle={() => toggle(entryId)}
        actions={
          <>
            <IconButton id={`${entryId}-up`} label={t.card.moveUp(title)} disabled={isFirst} onClick={() => move(-1)}>
              <ArrowUpIcon />
            </IconButton>
            <IconButton id={`${entryId}-down`} label={t.card.moveDown(title)} disabled={isLast} onClick={() => move(1)}>
              <ArrowDownIcon />
            </IconButton>
            <IconButton
              label={t.card.remove(title)}
              onClick={() => dispatch({ type: "entry/remove", sectionId, entryId, undoMessage: t.card.removed(title) })}
            >
              <TrashIcon />
            </IconButton>
          </>
        }
      >
        <div className="grid gap-4 p-4 sm:grid-cols-2">
          <Field label={labels.title}>
            <input
              value={entry.title}
              onChange={(event) => update({ title: event.target.value })}
              autoFocus={autoFocus}
              className={INPUT_CLASS}
            />
          </Field>
          {fields.subtitle ? (
            <Field label={labels.subtitle}>
              <input value={entry.subtitle} onChange={(event) => update({ subtitle: event.target.value })} className={INPUT_CLASS} />
            </Field>
          ) : null}
          {fields.location ? (
            <Field label={t.entry.location}>
              <input
                value={entry.location}
                onChange={(event) => update({ location: event.target.value })}
                autoComplete="off"
                className={INPUT_CLASS}
              />
            </Field>
          ) : null}
          {fields.dates ? (
            <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
              <YearMonthField legend={t.entry.start} value={entry.start} onChange={(start) => update({ start })} />
              <div className="flex flex-col gap-2">
                <YearMonthField legend={t.entry.end} value={entry.end} onChange={(end) => update({ end })} disabled={entry.current} />
                <label htmlFor={currentId} className="flex items-center gap-2 text-sm pointer-coarse:min-h-11">
                  <input
                    id={currentId}
                    type="checkbox"
                    checked={entry.current}
                    onChange={(event) => update({ current: event.target.checked })}
                    className="size-4 accent-accent"
                  />
                  {labels.current}
                </label>
              </div>
            </div>
          ) : null}
          {fields.details ? (
            <div className="sm:col-span-2">
              <RichTextField
                label={t.entry.details}
                value={entry.details}
                onChange={setDetails}
                placeholder={t.entry.detailsPlaceholder}
              />
            </div>
          ) : null}
        </div>
      </Disclosure>
    </li>
  );
});
