"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useLocale } from "@/i18n/LocaleProvider";
import type { Locale } from "@/i18n/locales";
import { AddSectionDialog } from "./components/AddSectionDialog";
import { EditorActionsProvider, type EditorActions } from "./components/editor-context";
import { PERSONAL_CARD_ID, PersonalEditor } from "./components/PersonalEditor";
import { Preview } from "./components/Preview";
import { SectionCard } from "./components/SectionCard";
import {
  BUTTON_CLASS,
  CloseIcon,
  DownloadIcon,
  FileIcon,
  INPUT_CLASS,
  PlusIcon,
  PRIMARY_BUTTON_CLASS,
  ResetIcon,
  RichMessage,
  UploadIcon,
} from "./components/ui";
import { buildCvDocument, buildCvParts, buildCvSlug, PAGE_SIZE_ORDER } from "./document";
import { createExampleCv } from "./example";
import { CV_LANGUAGES, cvLanguageFor } from "./i18n";
import {
  createCustomSection,
  createEmptyCv,
  createPresetSection,
  isCvBlank,
  resolveSectionTitle,
  type CvDocument,
  type CvLanguage,
  type EntryFields,
  type PageSize,
  type PresetId,
  type Section,
  type SectionKind,
  type TemplateId,
} from "./model";
import { cvMessages } from "./messages";
import { parseCvJson } from "./normalize";
import { printDocument } from "./print";
import { editorReducer, type EditorState } from "./state";
import { downloadTextFile, loadDraft, saveDraft, serializeCv } from "./storage";
import { getTemplate, TEMPLATES } from "./templates";

const AUTOSAVE_DELAY = 400;
const UNDO_TIMEOUT = 10_000;

/** Cards open on load: personal details, plus a fresh CV's empty first entries. */
function initialExpanded(cv: CvDocument): Set<string> {
  const open = new Set([PERSONAL_CARD_ID]);
  if (isCvBlank(cv)) {
    for (const section of cv.sections) {
      if (section.kind === "entries" && section.entries[0]) open.add(section.entries[0].id);
    }
  }
  return open;
}

/** The field a newly added section should put the cursor in. */
function firstFieldId(section: Section): string {
  if (section.kind === "entries" && section.entries[0]) return section.entries[0].id;
  if (section.kind === "items" && section.items[0]) return section.items[0].id;
  return section.id;
}

/**
 * A saved draft keeps the language it was written in. Only a brand-new CV
 * picks one, and it picks the editor's: someone on the Spanish page most
 * likely wants a Spanish CV, and can still switch it to English.
 */
function initState(locale: Locale): EditorState {
  return { cv: loadDraft() ?? createEmptyCv({ language: cvLanguageFor(locale) }), undo: null };
}

type Notice = { kind: "error" | "status"; message: string };

export function CvBuilder() {
  const locale = useLocale();
  const t = cvMessages[locale];
  const [state, dispatch] = useReducer(editorReducer, locale, initState);
  const { cv, undo } = state;
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => initialExpanded(state.cv));
  const [focusId, setFocusId] = useState<string | null>(null);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogKey, setDialogKey] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const importRef = useRef<HTMLInputElement>(null);

  const template = getTemplate(cv.settings.template);
  const blank = isCvBlank(cv);

  // The preview renders from a deferred copy: typing stays responsive and
  // the preview catches up as soon as the browser is idle.
  const deferredCv = useDeferredValue(cv);
  const parts = useMemo(() => buildCvParts(deferredCv), [deferredCv]);
  const previewBlank = useMemo(() => isCvBlank(deferredCv), [deferredCv]);

  // Autosave, debounced. The CV lives in this browser only (see storage.ts).
  useEffect(() => {
    const timer = window.setTimeout(() => setSaveFailed(!saveDraft(cv)), AUTOSAVE_DELAY);
    return () => window.clearTimeout(timer);
  }, [cv]);

  useEffect(() => {
    if (!undo) return;
    const timer = window.setTimeout(() => dispatch({ type: "undo/dismiss" }), UNDO_TIMEOUT);
    return () => window.clearTimeout(timer);
  }, [undo]);

  const toggle = useCallback((id: string) => {
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const reveal = useCallback((id: string) => {
    setExpanded((previous) => (previous.has(id) ? previous : new Set(previous).add(id)));
    setFocusId(id);
  }, []);

  const announce = useCallback((message: string) => setAnnouncement(message), []);

  const focusLater = useCallback((elementId: string) => {
    requestAnimationFrame(() => {
      const target = document.getElementById(elementId);
      // At the top or bottom edge the button is disabled; keep focus nearby.
      if (target instanceof HTMLButtonElement && target.disabled) {
        const sibling = elementId.endsWith("-up")
          ? document.getElementById(elementId.replace(/-up$/, "-down"))
          : document.getElementById(elementId.replace(/-down$/, "-up"));
        sibling?.focus();
      } else {
        target?.focus();
      }
    });
  }, []);

  const actions = useMemo<EditorActions>(
    () => ({ dispatch, toggle, reveal, announce, focusLater }),
    [toggle, reveal, announce, focusLater],
  );

  function replaceCv(next: CvDocument, undoMessage?: string) {
    dispatch({ type: "replace", cv: next, undoMessage });
    setExpanded(initialExpanded(next));
    setFocusId(null);
    setNotice(null);
  }

  function addSection(section: Section) {
    dispatch({ type: "section/add", section });
    setDialogOpen(false);
    setExpanded((previous) => new Set(previous).add(section.id));
    reveal(firstFieldId(section));
    announce(t.notices.sectionAdded(resolveSectionTitle(section, cv.settings.language)));
  }

  function openDialog() {
    setDialogKey((key) => key + 1);
    setDialogOpen(true);
  }

  async function handleSave() {
    setNotice(null);
    try {
      await printDocument(buildCvDocument(cv));
    } catch {
      setNotice({ kind: "error", message: t.notices.printFailed });
    }
  }

  function handleExport() {
    downloadTextFile(`${buildCvSlug(cv)}.json`, serializeCv(cv), "application/json");
    setNotice({ kind: "status", message: t.notices.exported });
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const imported = parseCvJson(await file.text());
      if (!imported) {
        setNotice({ kind: "error", message: t.notices.notACv(file.name) });
        return;
      }
      replaceCv(imported, blank ? undefined : t.notices.opened(file.name));
    } catch {
      setNotice({ kind: "error", message: t.notices.unreadable });
    }
  }

  const usedPresets = useMemo(
    () => new Set(cv.sections.flatMap((section) => (section.preset ? [section.preset] : []))),
    [cv.sections],
  );

  const settingsSelect = (
    label: string,
    value: string,
    onChange: (value: string) => void,
    options: ReadonlyArray<{ value: string; label: string }>,
    className = "",
  ) => (
    <label className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <span className="text-xs font-medium text-foreground/70">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className={`${INPUT_CLASS} pointer-coarse:min-h-11`}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <EditorActionsProvider value={actions}>
      <div className="flex flex-col gap-5">
        {/* Settings and document actions */}
        <div className="flex flex-col gap-3 rounded-default border border-border p-3 sm:p-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="grid flex-1 grid-cols-2 gap-3 min-[520px]:grid-cols-3 sm:max-w-xl">
              {settingsSelect(
                t.settings.design,
                cv.settings.template,
                (value) => dispatch({ type: "settings", patch: { template: value as TemplateId } }),
                TEMPLATES.map((option) => ({ value: option.id, label: option.name[locale] })),
                "col-span-2 min-[520px]:col-span-1",
              )}
              {settingsSelect(
                t.settings.cvLanguage,
                cv.settings.language,
                (value) => dispatch({ type: "settings", patch: { language: value as CvLanguage } }),
                CV_LANGUAGES.map((option) => ({ value: option.id, label: option.label })),
              )}
              {settingsSelect(
                t.settings.paper,
                cv.settings.pageSize,
                (value) => dispatch({ type: "settings", patch: { pageSize: value as PageSize } }),
                PAGE_SIZE_ORDER.map((size) => ({ value: size, label: t.pageSizes[size] })),
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              <input
                ref={importRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImport}
                className="sr-only"
                tabIndex={-1}
                aria-label={t.actions.chooseFile}
              />
              <button type="button" className={BUTTON_CLASS} onClick={() => importRef.current?.click()}>
                <UploadIcon />
                {t.actions.open}
              </button>
              <button type="button" className={BUTTON_CLASS} onClick={handleExport} disabled={blank}>
                <DownloadIcon />
                {t.actions.saveCopy}
              </button>
              <button
                type="button"
                className={BUTTON_CLASS}
                disabled={blank}
                onClick={() =>
                  replaceCv(createEmptyCv({ ...cv.settings }), t.notices.startedNew)
                }
              >
                <ResetIcon />
                {t.actions.startOver}
              </button>
              <button type="button" className={PRIMARY_BUTTON_CLASS} onClick={handleSave} disabled={blank}>
                <FileIcon />
                {t.actions.saveAsPdf}
              </button>
            </div>
          </div>
          <p className="text-xs text-foreground/60">
            <span className="font-medium text-foreground/80">{template.name[locale]}:</span> {template.description[locale]}
          </p>
          {notice ? (
            <p
              role={notice.kind === "error" ? "alert" : "status"}
              className={`text-sm ${notice.kind === "error" ? "text-red-600 dark:text-red-400" : "text-foreground/80"}`}
            >
              {notice.message}
            </p>
          ) : null}
        </div>

        {/* Phones show one pane at a time; wide screens show both. */}
        <div className="grid grid-cols-2 gap-1 rounded-default border border-border p-1 lg:hidden" role="group" aria-label={t.panes.label}>
          {(["edit", "preview"] as const).map((pane) => (
            <button
              key={pane}
              type="button"
              aria-pressed={view === pane}
              onClick={() => setView(pane)}
              className={`min-h-10 rounded-[calc(var(--radius)-2px)] text-sm font-medium transition pointer-coarse:min-h-11 ${
                view === pane ? "bg-foreground text-background" : "text-foreground/70 hover:bg-foreground/5"
              }`}
            >
              {pane === "edit" ? t.panes.edit : t.panes.preview}
            </button>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,7fr)_minmax(0,6fr)]">
          {/* Editor */}
          <div className={`${view === "edit" ? "flex" : "hidden"} min-w-0 flex-col gap-3 lg:flex`}>
            <PersonalEditor
              personal={cv.personal}
              expanded={expanded.has(PERSONAL_CARD_ID)}
              supportsPhoto={template.supportsPhoto}
            />

            <h2 className="sr-only">{t.sectionsHeading}</h2>
            {cv.sections.map((section, index) => (
              <SectionCard
                key={section.id}
                section={section}
                language={cv.settings.language}
                expanded={expanded.has(section.id)}
                expandedIds={expanded}
                focusId={focusId}
                isFirst={index === 0}
                isLast={index === cv.sections.length - 1}
              />
            ))}

            <button
              type="button"
              onClick={openDialog}
              className="flex min-h-12 items-center justify-center gap-2 rounded-default border border-dashed border-border text-sm font-medium text-foreground/80 transition hover:border-accent hover:bg-foreground/5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <PlusIcon />
              {t.addSection}
            </button>

            <div className="flex flex-col gap-1 pt-2 text-xs text-foreground/60">
              <p>
                <RichMessage text={t.storage.local} />
              </p>
              <p>
                <RichMessage text={t.storage.copy} />
              </p>
              {saveFailed ? (
                <p role="alert" className="text-red-600 dark:text-red-400">
                  {t.storage.failed}
                </p>
              ) : null}
            </div>
          </div>

          {/* Preview */}
          <div className={`${view === "preview" ? "block" : "hidden"} min-w-0 lg:block`}>
            <div className="flex flex-col gap-3 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto lg:overscroll-contain">
              <div className="rounded-default border border-border bg-foreground/[0.04] p-3 sm:p-4">
                {previewBlank ? (
                  <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
                    <p className="text-sm text-foreground/70">{t.preview.empty}</p>
                    <button
                      type="button"
                      className={BUTTON_CLASS}
                      onClick={() => replaceCv(createExampleCv(cv.settings.language, cv.settings.template))}
                    >
                      {t.preview.loadExample}
                    </button>
                    <p className="max-w-xs text-xs text-foreground/50">
                      {t.preview.exampleNote(t.preview.languageNames[cv.settings.language])}
                    </p>
                  </div>
                ) : (
                  <Preview parts={parts} stale={deferredCv !== cv} />
                )}
              </div>
              <p className="text-xs text-foreground/60">
                <RichMessage text={t.preview.printHint} />
              </p>
            </div>
          </div>
        </div>

        <AddSectionDialog
          key={dialogKey}
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          language={cv.settings.language}
          usedPresets={usedPresets}
          onAddPreset={(preset: PresetId) => addSection(createPresetSection(preset))}
          onAddCustom={(kind: SectionKind, title: string, fields: EntryFields) =>
            addSection(createCustomSection(kind, title, fields))
          }
        />

        <p className="sr-only" aria-live="polite">
          {announcement}
        </p>

        {undo ? (
          <div
            role="status"
            className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-md items-center gap-3 rounded-default border border-border bg-background px-4 py-3 text-sm shadow-lg"
          >
            <span className="min-w-0 flex-1">{undo.message}</span>
            <button
              type="button"
              onClick={() => dispatch({ type: "undo/apply" })}
              className="rounded-default px-2 py-1 font-semibold text-accent transition hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent pointer-coarse:min-h-11"
            >
              {t.undo.undo}
            </button>
            <button
              type="button"
              aria-label={t.undo.dismiss}
              onClick={() => dispatch({ type: "undo/dismiss" })}
              className="rounded-default p-1 text-foreground/60 transition hover:bg-foreground/10 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent pointer-coarse:p-3"
            >
              <CloseIcon />
            </button>
          </div>
        ) : null}
      </div>
    </EditorActionsProvider>
  );
}
