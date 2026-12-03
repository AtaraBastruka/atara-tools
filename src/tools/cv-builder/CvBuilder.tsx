"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { DropZone } from "@/components/ui/DropZone";
import { INPUT_CLASS } from "@/components/ui/Field";
import { FilePicker } from "@/components/ui/FilePicker";
import { IconButton } from "@/components/ui/IconButton";
import { CloseIcon, DownloadIcon, FileIcon, FolderIcon, PlusIcon, ResetIcon } from "@/components/ui/icons";
import { Notice } from "@/components/ui/Notice";
import { RichMessage } from "@/components/ui/RichMessage";
import { Workspace } from "@/components/ui/Workspace";
import { useLocale } from "@/i18n/LocaleProvider";
import type { Locale } from "@/i18n/locales";
import { AddSectionDialog } from "./components/AddSectionDialog";
import { DraftsDialog } from "./components/DraftsDialog";
import { EditorActionsProvider, type EditorActions } from "./components/editor-context";
import { ImportChoiceDialog } from "./components/ImportChoiceDialog";
import { PERSONAL_CARD_ID, PersonalEditor } from "./components/PersonalEditor";
import { Preview } from "./components/Preview";
import { SaveCopyDialog } from "./components/SaveCopyDialog";
import { SectionCard } from "./components/SectionCard";
import {
  aiCopyFileName,
  fullCopyFileName,
  parseCvFile,
  restoreRedacted,
  serializeAiCopy,
  serializeCv,
  type CvFile,
} from "./copies";
import { buildCvDocument, buildCvParts, PAGE_SIZE_ORDER } from "./document";
import { downloadTextFile } from "./download";
import { createExampleCv } from "./example";
import { CV_LANGUAGES, cvLanguageFor } from "./i18n";
import {
  createCustomSection,
  createEmptyCv,
  createId,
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
import { printDocument } from "./print";
import { editorReducer } from "./state";
import {
  deleteDraft,
  listDrafts,
  loadDraft,
  openInitialDraft,
  saveDraft,
  setActiveDraft,
  summarizeDraft,
  type DraftSummary,
} from "./storage";
import { getTemplate, TEMPLATES } from "./templates";

const CV_ACCEPT = "application/json,.json";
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
 * Opens the draft from last time. A saved draft keeps the language it was
 * written in. Only a brand-new CV picks one, and it picks the editor's:
 * someone on the Spanish page most likely wants a Spanish CV, and can
 * still switch it to English.
 */
function openFirstDraft(locale: Locale): { id: string; cv: CvDocument } {
  const { id, cv } = openInitialDraft();
  return { id, cv: cv ?? createEmptyCv({ language: cvLanguageFor(locale) }) };
}

type Notice = { kind: "error" | "status"; message: string };
type DialogName = "section" | "drafts" | "copy";
type PendingImport = CvFile & { fileName: string };

export function CvBuilder() {
  const locale = useLocale();
  const t = cvMessages[locale];
  const [first] = useState(() => openFirstDraft(locale));
  const [draftId, setDraftId] = useState(first.id);
  const [state, dispatch] = useReducer(editorReducer, first.cv, (cv) => ({ cv, undo: null }));
  const { cv, undo } = state;
  // The CV as last written to (or read from) storage, so autosave skips
  // a CV that is already there, such as a draft that was just opened.
  const savedRef = useRef(first.cv);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => initialExpanded(state.cv));
  const [focusId, setFocusId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogName | null>(null);
  const [dialogKey, setDialogKey] = useState(0);
  const [otherDrafts, setOtherDrafts] = useState<DraftSummary[]>([]);
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const template = getTemplate(cv.settings.template);
  const blank = isCvBlank(cv);

  // The preview renders from a deferred copy: typing stays responsive and
  // the preview catches up as soon as the browser is idle.
  const deferredCv = useDeferredValue(cv);
  const parts = useMemo(() => buildCvParts(deferredCv), [deferredCv]);
  const previewBlank = useMemo(() => isCvBlank(deferredCv), [deferredCv]);

  // Autosave, debounced. Drafts live in this browser only (see storage.ts).
  useEffect(() => {
    if (cv === savedRef.current) return;
    const timer = window.setTimeout(() => {
      savedRef.current = cv;
      setSaveFailed(!saveDraft(draftId, cv));
    }, AUTOSAVE_DELAY);
    return () => window.clearTimeout(timer);
  }, [cv, draftId]);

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

  const nameOf = (doc: CvDocument) => doc.personal.fullName.trim() || t.drafts.untitled;

  /** Writes a pending autosave now, before the open draft changes or is exported. */
  function flushSave() {
    if (cv === savedRef.current) return;
    savedRef.current = cv;
    setSaveFailed(!saveDraft(draftId, cv));
  }

  /** Switches the editor to draft `id`, whose CV is already stored (or empty). */
  function showDraft(id: string, next: CvDocument) {
    savedRef.current = next;
    setDraftId(id);
    setActiveDraft(id);
    replaceCv(next);
    // An undo offer belongs to the draft it was made in.
    dispatch({ type: "undo/dismiss" });
    setDialog(null);
  }

  function addSection(section: Section) {
    dispatch({ type: "section/add", section });
    setDialog(null);
    setExpanded((previous) => new Set(previous).add(section.id));
    reveal(firstFieldId(section));
    announce(t.notices.sectionAdded(resolveSectionTitle(section, cv.settings.language)));
  }

  function openDialog(name: DialogName) {
    setDialogKey((key) => key + 1);
    setDialog(name);
  }

  const closeDialog = useCallback(() => setDialog(null), []);

  // --- Drafts ---------------------------------------------------------------

  function openDrafts() {
    flushSave();
    setOtherDrafts(listDrafts().filter((draft) => draft.id !== draftId));
    openDialog("drafts");
  }

  function reportMissingDraft(id: string) {
    deleteDraft(id);
    setDialog(null);
    setNotice({ kind: "error", message: t.notices.draftMissing });
  }

  function handleOpenDraft(id: string) {
    const next = loadDraft(id);
    if (!next) return reportMissingDraft(id);
    showDraft(id, next);
    setNotice({ kind: "status", message: t.notices.draftOpened(nameOf(next)) });
  }

  function handleNewDraft() {
    showDraft(createId(), createEmptyCv({ ...cv.settings }));
    setNotice({ kind: "status", message: t.notices.draftCreated });
  }

  function handleDuplicateDraft(id: string) {
    const source = id === draftId ? cv : loadDraft(id);
    if (!source) return reportMissingDraft(id);
    const copyId = createId();
    setSaveFailed(!saveDraft(copyId, source));
    showDraft(copyId, source);
    setNotice({ kind: "status", message: t.notices.draftDuplicated(nameOf(source)) });
  }

  function handleDeleteDraft(id: string): boolean {
    if (!deleteDraft(id)) return false;
    const remaining = listDrafts();
    if (id !== draftId) {
      setOtherDrafts(remaining.filter((draft) => draft.id !== draftId));
      return true;
    }
    // The open draft is gone: show the most recent other one, or a new CV.
    const nextId = remaining[0]?.id;
    const next = nextId ? loadDraft(nextId) : null;
    if (nextId && next) showDraft(nextId, next);
    else showDraft(createId(), createEmptyCv({ ...cv.settings }));
    setNotice({ kind: "status", message: t.drafts.deleted(nameOf(cv)) });
    return true;
  }

  // --- Copies -----------------------------------------------------------------

  function openSaveCopy() {
    // A copy for AI names this draft, so it must be in storage to come back to.
    flushSave();
    openDialog("copy");
  }

  function handleDownloadFull() {
    downloadTextFile(fullCopyFileName(cv), serializeCv(cv), "application/json");
    setDialog(null);
    setNotice({ kind: "status", message: t.notices.exported });
  }

  function handleDownloadAi() {
    downloadTextFile(aiCopyFileName(cv), serializeAiCopy(cv, draftId, t.saveCopy.instructions), "application/json");
    setDialog(null);
    setNotice({ kind: "status", message: t.notices.exportedForAi });
  }

  async function handleCopyAi() {
    await navigator.clipboard.writeText(serializeAiCopy(cv, draftId, t.saveCopy.instructions));
  }

  async function handleSave() {
    setNotice(null);
    try {
      await printDocument(buildCvDocument(cv));
    } catch {
      setNotice({ kind: "error", message: t.notices.printFailed });
    }
  }

  async function handleImport(file: File) {
    let parsed: CvFile | null;
    try {
      parsed = parseCvFile(await file.text());
    } catch {
      setNotice({ kind: "error", message: t.notices.unreadable });
      return;
    }
    if (!parsed) {
      setNotice({ kind: "error", message: t.notices.notACv(file.name) });
      return;
    }
    // Into an empty CV there's nothing to lose, so no question.
    if (blank) applyImport({ ...parsed, fileName: file.name }, "replace");
    else setPendingImport({ ...parsed, fileName: file.name });
  }

  /**
   * Where a copy for AI gets back the details it left out: the draft it was
   * made from, if it's still in this browser. Failing that, the CV it is
   * replacing is the best guess for whose it is.
   */
  function restoreSourceFor(file: CvFile, mode: "new" | "replace"): CvDocument | null {
    if (!file.aiCopy) return null;
    const { draft } = file.aiCopy;
    if (draft === draftId) return cv;
    const stored = draft ? loadDraft(draft) : null;
    if (stored) return stored;
    return mode === "replace" && !blank ? cv : null;
  }

  function applyImport(file: PendingImport, mode: "new" | "replace") {
    setPendingImport(null);
    const source = restoreSourceFor(file, mode);
    const next = source ? restoreRedacted(file.cv, source) : file.cv;
    const details = file.aiCopy ? (source ? t.notices.detailsRestored : t.notices.detailsMissing) : null;

    if (mode === "new") {
      flushSave();
      const id = createId();
      setSaveFailed(!saveDraft(id, next));
      showDraft(id, next);
      setNotice({ kind: "status", message: [t.notices.openedAsNew(file.fileName), details].filter(Boolean).join(" ") });
      return;
    }

    replaceCv(next, blank ? undefined : t.notices.opened(file.fileName));
    const message = [blank ? t.notices.opened(file.fileName) : null, details].filter(Boolean).join(" ");
    if (message) setNotice({ kind: "status", message });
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
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className={`${INPUT_CLASS} pointer-coarse:min-h-11`}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );

  const toolbar = (
    <>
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
          <Button onClick={openDrafts} aria-haspopup="dialog">
            <FolderIcon />
            {t.actions.drafts}
          </Button>
          <FilePicker accept={CV_ACCEPT} inputLabel={t.actions.chooseFile} onFile={handleImport}>
            {t.actions.open}
          </FilePicker>
          <Button onClick={openSaveCopy} disabled={blank} aria-haspopup="dialog">
            <DownloadIcon />
            {t.actions.saveCopy}
          </Button>
          <Button
            disabled={blank}
            onClick={() => replaceCv(createEmptyCv({ ...cv.settings }), t.notices.startedNew)}
          >
            <ResetIcon />
            {t.actions.startOver}
          </Button>
          <Button variant="primary" onClick={handleSave} disabled={blank}>
            <FileIcon />
            {t.actions.saveAsPdf}
          </Button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        <span className="font-medium text-foreground">{template.name[locale]}:</span> {template.description[locale]}
      </p>
      {notice ? <Notice tone={notice.kind === "error" ? "error" : "success"}>{notice.message}</Notice> : null}
    </>
  );

  const editor = (
    <div className="flex flex-col gap-3">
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
        onClick={() => openDialog("section")}
        className="flex min-h-12 items-center justify-center gap-2 rounded-default border border-dashed border-input text-sm font-medium transition-colors hover:border-accent hover:bg-surface"
      >
        <PlusIcon />
        {t.addSection}
      </button>

      <div className="flex flex-col gap-1 pt-2 text-xs text-muted-foreground">
        <p>
          <RichMessage text={t.storage.local} />
        </p>
        <p>
          <RichMessage text={t.storage.copy} />
        </p>
        {saveFailed ? <Notice tone="error">{t.storage.failed}</Notice> : null}
      </div>
    </div>
  );

  const preview = (
    <>
      <div className="rounded-default border border-border bg-surface p-3 sm:p-4">
        {previewBlank ? (
          <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
            <p className="text-sm text-muted-foreground">{t.preview.empty}</p>
            <Button onClick={() => replaceCv(createExampleCv(cv.settings.language, cv.settings.template))}>
              {t.preview.loadExample}
            </Button>
            <p className="max-w-xs text-xs text-muted-foreground">
              {t.preview.exampleNote(t.preview.languageNames[cv.settings.language])}
            </p>
          </div>
        ) : (
          <Preview parts={parts} stale={deferredCv !== cv} />
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        <RichMessage text={t.preview.printHint} />
      </p>
    </>
  );

  return (
    <EditorActionsProvider value={actions}>
      <DropZone
        accept={CV_ACCEPT}
        onFile={handleImport}
        onReject={(file) => setNotice({ kind: "error", message: t.notices.notACv(file.name) })}
      >
        <Workspace toolbar={toolbar} editor={editor} preview={preview} />
      </DropZone>
      <AddSectionDialog
        key={`section-${dialogKey}`}
        open={dialog === "section"}
        onClose={closeDialog}
        language={cv.settings.language}
        usedPresets={usedPresets}
        onAddPreset={(preset: PresetId) => addSection(createPresetSection(preset))}
        onAddCustom={(kind: SectionKind, title: string, fields: EntryFields) =>
          addSection(createCustomSection(kind, title, fields))
        }
      />
      <DraftsDialog
        key={`drafts-${dialogKey}`}
        open={dialog === "drafts"}
        onClose={closeDialog}
        current={summarizeDraft(draftId, cv, 0)}
        currentBlank={blank}
        others={otherDrafts}
        onNew={handleNewDraft}
        onOpen={handleOpenDraft}
        onDuplicate={handleDuplicateDraft}
        onDelete={handleDeleteDraft}
      />
      <SaveCopyDialog
        key={`copy-${dialogKey}`}
        open={dialog === "copy"}
        onClose={closeDialog}
        onDownloadFull={handleDownloadFull}
        onDownloadAi={handleDownloadAi}
        onCopyAi={handleCopyAi}
      />
      <ImportChoiceDialog
        fileName={pendingImport?.fileName ?? null}
        currentName={nameOf(cv)}
        onClose={() => setPendingImport(null)}
        onOpenAsNew={() => pendingImport && applyImport(pendingImport, "new")}
        onReplace={() => pendingImport && applyImport(pendingImport, "replace")}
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
            className="rounded-default px-2 py-1 font-semibold text-accent transition-colors hover:bg-accent/10 pointer-coarse:min-h-11"
          >
            {t.undo.undo}
          </button>
          <IconButton label={t.undo.dismiss} onClick={() => dispatch({ type: "undo/dismiss" })}>
            <CloseIcon />
          </IconButton>
        </div>
      ) : null}
    </EditorActionsProvider>
  );
}
