"use client";

import { createContext, useContext } from "react";
import type { Dispatch } from "react";
import type { CvAction } from "../state";

/**
 * Stable callbacks the editor's cards need. Everything here keeps its
 * identity for the editor's lifetime, so passing them through context
 * never re-renders a memoised card; state that changes (which cards are
 * open, which field to focus) is passed as props instead, where memo can
 * compare it.
 */
export interface EditorActions {
  dispatch: Dispatch<CvAction>;
  /** Opens or closes a card (personal details, a section, an entry). */
  toggle: (id: string) => void;
  /** Opens a newly added card and moves focus into its first field. */
  reveal: (id: string) => void;
  /** Polite screen-reader announcement, e.g. after reordering. */
  announce: (message: string) => void;
  /** Focuses an element by id after the next paint (React may have moved it). */
  focusLater: (elementId: string) => void;
}

const EditorActionsContext = createContext<EditorActions | null>(null);

export const EditorActionsProvider = EditorActionsContext.Provider;

export function useEditorActions(): EditorActions {
  const actions = useContext(EditorActionsContext);
  if (!actions) throw new Error("useEditorActions must be used inside EditorActionsProvider");
  return actions;
}
