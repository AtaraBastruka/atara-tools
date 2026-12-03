/**
 * Editor state: the CV plus a one-step undo for destructive actions.
 *
 * The reducer is pure — every id is minted by the caller (see the
 * factories in ./model.ts) and passed in on the action — so it is
 * deterministic and tested directly. Unchanged sections keep their object
 * identity through every update, which is what lets the memoised section
 * editors skip re-rendering while the user types elsewhere.
 *
 * Undo instead of "Are you sure?": removing a section, entry or item (and
 * replacing the whole CV) offers an Undo for a few seconds. Any other edit
 * retires the offer, so undo can never silently roll back newer typing.
 */

import type {
  CvDocument,
  CvSettings,
  Entry,
  EntryFields,
  Item,
  PersonalInfo,
  Section,
} from "./model";

export interface UndoOffer {
  message: string;
  snapshot: CvDocument;
}

export interface EditorState {
  cv: CvDocument;
  undo: UndoOffer | null;
}

export interface SectionPatch {
  title?: string;
  hidden?: boolean;
  /** Text sections only. */
  body?: string;
  /** Entries sections only. */
  fields?: Partial<EntryFields>;
  /** Items sections only. */
  onRequest?: boolean;
  onRequestNote?: string;
}

type Delta = -1 | 1;

export type CvAction =
  | { type: "replace"; cv: CvDocument; undoMessage?: string }
  | { type: "settings"; patch: Partial<CvSettings> }
  | { type: "personal"; patch: Partial<PersonalInfo> }
  | { type: "section/add"; section: Section }
  | { type: "section/update"; sectionId: string; patch: SectionPatch }
  | { type: "section/move"; sectionId: string; delta: Delta }
  | { type: "section/remove"; sectionId: string; undoMessage: string }
  | { type: "entry/add"; sectionId: string; entry: Entry }
  | { type: "entry/update"; sectionId: string; entryId: string; patch: Partial<Omit<Entry, "id">> }
  | { type: "entry/move"; sectionId: string; entryId: string; delta: Delta }
  | { type: "entry/remove"; sectionId: string; entryId: string; undoMessage: string }
  | { type: "item/add"; sectionId: string; item: Item }
  | { type: "item/update"; sectionId: string; itemId: string; patch: Partial<Omit<Item, "id">> }
  | { type: "item/move"; sectionId: string; itemId: string; delta: Delta }
  | { type: "item/remove"; sectionId: string; itemId: string; undoMessage: string }
  | { type: "undo/apply" }
  | { type: "undo/dismiss" };

/** Moves the element with `id` one step; returns the same array at an edge. */
function moveById<T extends { id: string }>(list: T[], id: string, delta: Delta): T[] {
  const from = list.findIndex((element) => element.id === id);
  const to = from + delta;
  if (from === -1 || to < 0 || to >= list.length) return list;
  const next = list.slice();
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

function updateById<T extends { id: string }>(list: T[], id: string, update: (element: T) => T): T[] {
  let changed = false;
  const next = list.map((element) => {
    if (element.id !== id) return element;
    const updated = update(element);
    if (updated !== element) changed = true;
    return updated;
  });
  return changed ? next : list;
}

function removeById<T extends { id: string }>(list: T[], id: string): T[] {
  const next = list.filter((element) => element.id !== id);
  return next.length === list.length ? list : next;
}

function withSections(cv: CvDocument, sections: Section[]): CvDocument {
  return sections === cv.sections ? cv : { ...cv, sections };
}

function updateSection(cv: CvDocument, sectionId: string, update: (section: Section) => Section): CvDocument {
  return withSections(cv, updateById(cv.sections, sectionId, update));
}

function applySectionPatch(section: Section, patch: SectionPatch): Section {
  const next: Section = { ...section };
  if (patch.title !== undefined) next.title = patch.title;
  if (patch.hidden !== undefined) next.hidden = patch.hidden;
  if (patch.body !== undefined && next.kind === "text") next.body = patch.body;
  if (patch.fields && next.kind === "entries") next.fields = { ...next.fields, ...patch.fields };
  if (patch.onRequest !== undefined && next.kind === "items") next.onRequest = patch.onRequest;
  if (patch.onRequestNote !== undefined && next.kind === "items") next.onRequestNote = patch.onRequestNote;
  return next;
}

function updateEntries(cv: CvDocument, sectionId: string, update: (entries: Entry[]) => Entry[]): CvDocument {
  return updateSection(cv, sectionId, (section) => {
    if (section.kind !== "entries") return section;
    const entries = update(section.entries);
    return entries === section.entries ? section : { ...section, entries };
  });
}

function updateItems(cv: CvDocument, sectionId: string, update: (items: Item[]) => Item[]): CvDocument {
  return updateSection(cv, sectionId, (section) => {
    if (section.kind !== "items") return section;
    const items = update(section.items);
    return items === section.items ? section : { ...section, items };
  });
}

/** The CV-only reducer, with no knowledge of undo. Exported for tests. */
export function cvReducer(cv: CvDocument, action: CvAction): CvDocument {
  switch (action.type) {
    case "replace":
      return action.cv;
    case "settings":
      return { ...cv, settings: { ...cv.settings, ...action.patch } };
    case "personal":
      return { ...cv, personal: { ...cv.personal, ...action.patch } };

    case "section/add":
      return withSections(cv, [...cv.sections, action.section]);
    case "section/update":
      return updateSection(cv, action.sectionId, (section) => applySectionPatch(section, action.patch));
    case "section/move":
      return withSections(cv, moveById(cv.sections, action.sectionId, action.delta));
    case "section/remove":
      return withSections(cv, removeById(cv.sections, action.sectionId));

    case "entry/add":
      return updateEntries(cv, action.sectionId, (entries) => [...entries, action.entry]);
    case "entry/update":
      return updateEntries(cv, action.sectionId, (entries) =>
        updateById(entries, action.entryId, (entry) => ({ ...entry, ...action.patch })),
      );
    case "entry/move":
      return updateEntries(cv, action.sectionId, (entries) => moveById(entries, action.entryId, action.delta));
    case "entry/remove":
      return updateEntries(cv, action.sectionId, (entries) => removeById(entries, action.entryId));

    case "item/add":
      return updateItems(cv, action.sectionId, (items) => [...items, action.item]);
    case "item/update":
      return updateItems(cv, action.sectionId, (items) =>
        updateById(items, action.itemId, (item) => ({ ...item, ...action.patch })),
      );
    case "item/move":
      return updateItems(cv, action.sectionId, (items) => moveById(items, action.itemId, action.delta));
    case "item/remove":
      return updateItems(cv, action.sectionId, (items) => removeById(items, action.itemId));

    case "undo/apply":
    case "undo/dismiss":
      return cv;
  }
}

export function editorReducer(state: EditorState, action: CvAction): EditorState {
  if (action.type === "undo/apply") {
    return state.undo ? { cv: state.undo.snapshot, undo: null } : state;
  }
  if (action.type === "undo/dismiss") {
    return state.undo ? { ...state, undo: null } : state;
  }

  const cv = cvReducer(state.cv, action);
  if (cv === state.cv) return state;

  const undoMessage = "undoMessage" in action ? action.undoMessage : undefined;
  return {
    cv,
    undo: undoMessage ? { message: undoMessage, snapshot: state.cv } : null,
  };
}
