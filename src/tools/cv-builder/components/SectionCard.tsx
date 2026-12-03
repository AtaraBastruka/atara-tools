"use client";

import { memo, useCallback, useId } from "react";
import { useMessages } from "@/i18n/LocaleProvider";
import { cvMessages, entryLabelsFor, itemLabelsFor, textPlaceholderFor, type CvMessages } from "../messages";
import {
  canPrintOnRequest,
  createEntry,
  createItem,
  isItemBlank,
  isSectionBlank,
  ON_REQUEST_NOTES,
  PRESETS,
  printsOnRequest,
  resolveOnRequestNote,
  resolveSectionTitle,
  type CvLanguage,
  type EntriesSection,
  type EntryFields,
  type Item,
  type ItemsSection,
  type Section,
  type TextSection,
} from "../model";
import { Disclosure } from "./Disclosure";
import { useEditorActions } from "./editor-context";
import { EntryEditor } from "./EntryEditor";
import { RichTextField } from "./RichTextField";
import { Button } from "@/components/ui/Button";
import { Field, HINT_CLASS, INPUT_CLASS } from "@/components/ui/Field";
import { IconButton } from "@/components/ui/IconButton";
import { ArrowDownIcon, ArrowUpIcon, EyeIcon, EyeOffIcon, PlusIcon, TrashIcon } from "@/components/ui/icons";

/** One-line description of a collapsed section's contents. */
function summarize(section: Section, t: CvMessages, language: CvLanguage): string {
  if (isSectionBlank(section)) return t.section.empty;
  switch (section.kind) {
    case "entries": {
      const titles = section.entries.map((entry) => entry.title.trim()).filter(Boolean);
      return titles.length
        ? titles.join(", ")
        : t.section.count(section.entries.length, entryLabelsFor(section, t));
    }
    case "text":
      return section.body
        .split("\n")
        .map((line) => line.replace(/^\s*[-*•·▪◦‣–]\s+/, "").replace(/[*_]/g, "").trim())
        .filter(Boolean)
        .join(" · ");
    case "items":
      if (printsOnRequest(section)) return resolveOnRequestNote(section, language);
      return section.items
        .map((item) => item.label.trim())
        .filter(Boolean)
        .join(", ");
  }
}

const FIELD_KEYS: ReadonlyArray<keyof EntryFields> = ["subtitle", "location", "dates", "details"];

function EntriesBody({
  section,
  expandedIds,
  focusId,
}: {
  section: EntriesSection;
  expandedIds: ReadonlySet<string>;
  focusId: string | null;
}) {
  const t = useMessages(cvMessages);
  const { dispatch, reveal } = useEditorActions();
  const labels = entryLabelsFor(section, t);
  const fieldNames: Record<keyof EntryFields, string> = {
    subtitle: labels.subtitle,
    ...t.section.fieldNames,
  };

  function addEntry() {
    const entry = createEntry();
    dispatch({ type: "entry/add", sectionId: section.id, entry });
    reveal(entry.id);
  }

  return (
    <>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">{t.section.fieldsOn(labels.noun)}</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {FIELD_KEYS.map((key) => (
            <label key={key} className="flex items-center gap-2 text-sm pointer-coarse:min-h-11">
              <input
                type="checkbox"
                checked={section.fields[key]}
                onChange={(event) =>
                  dispatch({
                    type: "section/update",
                    sectionId: section.id,
                    patch: { fields: { [key]: event.target.checked } },
                  })
                }
                className="size-4 accent-[var(--accent)]"
              />
              {fieldNames[key]}
            </label>
          ))}
        </div>
      </fieldset>

      {section.entries.length ? (
        <ul className="flex flex-col gap-3">
          {section.entries.map((entry, index) => (
            <EntryEditor
              key={entry.id}
              sectionId={section.id}
              entry={entry}
              fields={section.fields}
              labels={labels}
              expanded={expandedIds.has(entry.id)}
              autoFocus={focusId === entry.id}
              isFirst={index === 0}
              isLast={index === section.entries.length - 1}
            />
          ))}
        </ul>
      ) : null}

      <Button className="self-start" onClick={addEntry}>
        <PlusIcon />
        {t.section.add(labels.noun)}
      </Button>
    </>
  );
}

function TextBody({ section, autoFocus }: { section: TextSection; autoFocus: boolean }) {
  const t = useMessages(cvMessages);
  const { dispatch } = useEditorActions();
  const sectionId = section.id;
  const setBody = useCallback(
    (body: string) => dispatch({ type: "section/update", sectionId, patch: { body } }),
    [dispatch, sectionId],
  );
  return (
    <RichTextField
      label={t.section.content}
      value={section.body}
      onChange={setBody}
      placeholder={textPlaceholderFor(section, t)}
      minRows={5}
      autoFocus={autoFocus}
    />
  );
}

const ItemRow = memo(function ItemRow({
  sectionId,
  item,
  labelText,
  detailText,
  isFirst,
  isLast,
  autoFocus,
}: {
  sectionId: string;
  item: Item;
  labelText: string;
  detailText: string;
  isFirst: boolean;
  isLast: boolean;
  autoFocus: boolean;
}) {
  const t = useMessages(cvMessages);
  const { dispatch, announce, focusLater } = useEditorActions();
  const itemId = item.id;
  const name = item.label.trim() || t.section.thisItem;

  function move(delta: -1 | 1) {
    dispatch({ type: "item/move", sectionId, itemId, delta });
    announce(t.card.moved(name, delta < 0));
    focusLater(`${itemId}-${delta < 0 ? "up" : "down"}`);
  }

  return (
    <li className="grid gap-3 rounded-default border border-border bg-surface/60 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto] sm:items-start">
      <Field label={labelText}>
        <input
          value={item.label}
          autoFocus={autoFocus}
          onChange={(event) => dispatch({ type: "item/update", sectionId, itemId, patch: { label: event.target.value } })}
          className={INPUT_CLASS}
        />
      </Field>
      <Field label={detailText}>
        <textarea
          value={item.detail}
          rows={2}
          onChange={(event) => dispatch({ type: "item/update", sectionId, itemId, patch: { detail: event.target.value } })}
          className={`${INPUT_CLASS} resize-y [field-sizing:content]`}
        />
      </Field>
      <div className="flex justify-end gap-0.5 sm:pt-6">
        <IconButton id={`${itemId}-up`} label={t.card.moveUp(name)} disabled={isFirst} onClick={() => move(-1)}>
          <ArrowUpIcon />
        </IconButton>
        <IconButton id={`${itemId}-down`} label={t.card.moveDown(name)} disabled={isLast} onClick={() => move(1)}>
          <ArrowDownIcon />
        </IconButton>
        <IconButton
          label={t.card.remove(name)}
          onClick={() => dispatch({ type: "item/remove", sectionId, itemId, undoMessage: t.card.removed(name) })}
        >
          <TrashIcon />
        </IconButton>
      </div>
    </li>
  );
});

/** References only: print "Available upon request." instead of the people. */
function OnRequestOption({ section, language }: { section: ItemsSection; language: CvLanguage }) {
  const t = useMessages(cvMessages);
  const { dispatch } = useEditorActions();
  const hintId = useId();
  const sectionId = section.id;
  const defaultNote = ON_REQUEST_NOTES[language];

  return (
    <div className="flex flex-col gap-3 rounded-default border border-border bg-surface/60 p-3">
      <div className="flex flex-col gap-1">
        <label className="flex items-center gap-2.5 text-sm font-medium pointer-coarse:min-h-11">
          <input
            type="checkbox"
            checked={section.onRequest}
            aria-describedby={hintId}
            onChange={(event) =>
              dispatch({ type: "section/update", sectionId, patch: { onRequest: event.target.checked } })
            }
            className="size-4 shrink-0 accent-[var(--accent)]"
          />
          {t.references.private}
        </label>
        <p id={hintId} className={`${HINT_CLASS} pl-6.5`}>
          {t.references.privateHint(resolveOnRequestNote(section, language))}
        </p>
      </div>
      {section.onRequest ? (
        <Field label={t.references.note} hint={t.references.noteHint(defaultNote)}>
          <input
            value={section.onRequestNote}
            placeholder={defaultNote}
            onChange={(event) =>
              dispatch({ type: "section/update", sectionId, patch: { onRequestNote: event.target.value } })
            }
            className={INPUT_CLASS}
          />
        </Field>
      ) : null}
    </div>
  );
}

function ItemsBody({
  section,
  language,
  focusId,
}: {
  section: ItemsSection;
  language: CvLanguage;
  focusId: string | null;
}) {
  const t = useMessages(cvMessages);
  const { dispatch, reveal } = useEditorActions();
  const labels = itemLabelsFor(section, t);
  const option = canPrintOnRequest(section) ? <OnRequestOption section={section} language={language} /> : null;

  // Kept private: the people stay in the draft but out of the way, so it's
  // obvious they won't print. Unticking the option brings them back.
  if (printsOnRequest(section)) {
    const kept = section.items.filter((item) => !isItemBlank(item)).length;
    return (
      <>
        {option}
        {kept ? <p className={HINT_CLASS}>{t.references.kept(kept)}</p> : null}
      </>
    );
  }

  return (
    <>
      {option}
      {section.items.length ? (
        <ul className="flex flex-col gap-3">
          {section.items.map((item, index) => (
            <ItemRow
              key={item.id}
              sectionId={section.id}
              item={item}
              labelText={labels.label}
              detailText={labels.detail}
              isFirst={index === 0}
              isLast={index === section.items.length - 1}
              autoFocus={focusId === item.id}
            />
          ))}
        </ul>
      ) : null}
      <Button
        className="self-start"
        onClick={() => {
          const item = createItem();
          dispatch({ type: "item/add", sectionId: section.id, item });
          reveal(item.id);
        }}
      >
        <PlusIcon />
        {t.section.add(labels.noun)}
      </Button>
    </>
  );
}

export const SectionCard = memo(function SectionCard({
  section,
  language,
  expanded,
  expandedIds,
  focusId,
  isFirst,
  isLast,
}: {
  section: Section;
  language: CvLanguage;
  expanded: boolean;
  expandedIds: ReadonlySet<string>;
  focusId: string | null;
  isFirst: boolean;
  isLast: boolean;
}) {
  const t = useMessages(cvMessages);
  const { dispatch, toggle, announce, focusLater } = useEditorActions();
  const titleInputId = useId();
  const sectionId = section.id;
  const title = resolveSectionTitle(section, language);
  const defaultTitle = section.preset ? PRESETS[section.preset].titles[language] : "";

  function move(delta: -1 | 1) {
    dispatch({ type: "section/move", sectionId, delta });
    announce(t.card.moved(title, delta < 0));
    focusLater(`${sectionId}-${delta < 0 ? "up" : "down"}`);
  }

  return (
    <section className="rounded-default border border-border bg-background" aria-label={t.section.region(title)}>
      <Disclosure
        id={sectionId}
        level={3}
        title={title}
        summary={summarize(section, t, language)}
        expanded={expanded}
        onToggle={() => toggle(sectionId)}
        muted={section.hidden}
        badge={
          section.hidden ? (
            <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {t.section.hidden}
            </span>
          ) : null
        }
        actions={
          <>
            <IconButton id={`${sectionId}-up`} label={t.card.moveUp(title)} disabled={isFirst} onClick={() => move(-1)}>
              <ArrowUpIcon />
            </IconButton>
            <IconButton id={`${sectionId}-down`} label={t.card.moveDown(title)} disabled={isLast} onClick={() => move(1)}>
              <ArrowDownIcon />
            </IconButton>
            <IconButton
              label={section.hidden ? t.section.show(title) : t.section.hide(title)}
              onClick={() => dispatch({ type: "section/update", sectionId, patch: { hidden: !section.hidden } })}
            >
              {section.hidden ? <EyeOffIcon /> : <EyeIcon />}
            </IconButton>
            <IconButton
              label={t.card.remove(title)}
              onClick={() => dispatch({ type: "section/remove", sectionId, undoMessage: t.section.removed(title) })}
            >
              <TrashIcon />
            </IconButton>
          </>
        }
      >
        <div className="flex flex-col gap-4 p-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={titleInputId} className="text-sm font-medium">
              {t.section.titleLabel}
            </label>
            <input
              id={titleInputId}
              value={section.title}
              placeholder={defaultTitle || t.section.titleLabel}
              onChange={(event) => dispatch({ type: "section/update", sectionId, patch: { title: event.target.value } })}
              className={INPUT_CLASS}
            />
            <span className={HINT_CLASS}>
              {defaultTitle ? t.section.titleHint(defaultTitle) : t.section.kindName[section.kind]}
            </span>
          </div>

          {section.kind === "entries" ? (
            <EntriesBody section={section} expandedIds={expandedIds} focusId={focusId} />
          ) : section.kind === "text" ? (
            <TextBody section={section} autoFocus={focusId === sectionId} />
          ) : (
            <ItemsBody section={section} language={language} focusId={focusId} />
          )}
        </div>
      </Disclosure>
    </section>
  );
});
