"use client";

import { memo, useId, useRef } from "react";
import type { KeyboardEvent } from "react";
import { useMessages } from "@/i18n/LocaleProvider";
import { continueListEdit, linkEdit, toggleBulletsEdit, wrapEdit, type TextEdit } from "../editing";
import { cvMessages } from "../messages";
import { HINT_CLASS } from "@/components/ui/Field";
import { BoldIcon, ItalicIcon, LinkIcon, ListIcon } from "@/components/ui/icons";

/**
 * Applies an edit through the browser's editing command so it joins the
 * native undo stack and fires a normal input event (which reaches React's
 * onChange). Where execCommand is unavailable, falls back to setRangeText
 * and reports the new value directly.
 */
function applyEdit(textarea: HTMLTextAreaElement, edit: TextEdit, onChange: (value: string) => void) {
  textarea.focus();
  textarea.setSelectionRange(edit.start, edit.end);

  let applied = false;
  try {
    applied =
      typeof document.execCommand === "function" &&
      (edit.insert
        ? document.execCommand("insertText", false, edit.insert)
        : document.execCommand("delete", false));
  } catch {
    applied = false;
  }

  if (!applied) {
    textarea.setRangeText(edit.insert, edit.start, edit.end, "end");
    onChange(textarea.value);
  }
  textarea.setSelectionRange(edit.selectStart, edit.selectEnd);
}

const IS_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = IS_MAC ? "⌘" : "Ctrl+";

/**
 * A textarea with a small formatting toolbar. The value is Markdown-lite
 * (see ../richtext.ts): readable as plain text, stored as plain text, and
 * the live preview beside it shows the formatted result. Chosen over a
 * WYSIWYG editor on purpose — no 100 KB editor dependency, nothing a
 * paste from Word can smuggle in, and ATS parsers only ever see the text.
 */
export const RichTextField = memo(function RichTextField({
  label,
  value,
  onChange,
  placeholder,
  minRows = 4,
  autoFocus = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minRows?: number;
  autoFocus?: boolean;
}) {
  const t = useMessages(cvMessages).richText;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const hintId = `${id}-hint`;

  function run(makeEdit: (textarea: HTMLTextAreaElement) => TextEdit | null) {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const edit = makeEdit(textarea);
    if (edit) applyEdit(textarea, edit, onChange);
  }

  // The placeholder text a button inserts when nothing is selected is typed
  // into the field for the user to overwrite, so it follows the editor's language.
  const bold = () => run((area) => wrapEdit(area.value, area.selectionStart, area.selectionEnd, "**", t.boldText));
  const italic = () => run((area) => wrapEdit(area.value, area.selectionStart, area.selectionEnd, "*", t.italicText));
  const bullets = () => run((area) => toggleBulletsEdit(area.value, area.selectionStart, area.selectionEnd));
  const link = () => run((area) => linkEdit(area.value, area.selectionStart, area.selectionEnd, t.linkText));

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) return;
    const mod = event.metaKey || event.ctrlKey;

    if (mod && !event.altKey && (event.key === "b" || event.key === "i")) {
      event.preventDefault();
      if (event.key === "b") bold();
      else italic();
      return;
    }

    if (event.key === "Enter" && !event.shiftKey && !mod) {
      const textarea = event.currentTarget;
      if (textarea.selectionStart !== textarea.selectionEnd) return;
      const edit = continueListEdit(textarea.value, textarea.selectionStart);
      if (edit) {
        event.preventDefault();
        applyEdit(textarea, edit, onChange);
      }
    }
  }

  const toolButton =
    "inline-flex size-8 items-center justify-center rounded-[calc(var(--radius)-2px)] text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:outline-offset-0 pointer-coarse:size-11";

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="overflow-hidden rounded-default border border-input transition-[border-color,box-shadow] focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/30">
        <div
          role="toolbar"
          aria-label={t.toolbar(label)}
          aria-controls={id}
          className="flex items-center gap-0.5 border-b border-border bg-surface px-1 py-1"
        >
          {/* onMouseDown preventDefault keeps the textarea's selection while clicking. */}
          <button type="button" className={toolButton} onMouseDown={(e) => e.preventDefault()} onClick={bold} aria-label={t.bold(MOD)} title={t.bold(MOD)}>
            <BoldIcon />
          </button>
          <button type="button" className={toolButton} onMouseDown={(e) => e.preventDefault()} onClick={italic} aria-label={t.italic(MOD)} title={t.italic(MOD)}>
            <ItalicIcon />
          </button>
          <button type="button" className={toolButton} onMouseDown={(e) => e.preventDefault()} onClick={bullets} aria-label={t.bullets} title={t.bullets}>
            <ListIcon />
          </button>
          <button type="button" className={toolButton} onMouseDown={(e) => e.preventDefault()} onClick={link} aria-label={t.link} title={t.link}>
            <LinkIcon />
          </button>
        </div>
        <textarea
          ref={textareaRef}
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          autoFocus={autoFocus}
          placeholder={placeholder}
          rows={minRows}
          aria-describedby={hintId}
          className="block w-full resize-y bg-background px-3 py-2 text-sm leading-relaxed outline-none [field-sizing:content] placeholder:text-muted-foreground"
          style={{ minHeight: `${minRows * 1.625 + 1}rem` }}
        />
      </div>
      <p id={hintId} className={HINT_CLASS}>
        {t.hintBulletBefore} <code className="font-mono">-</code> {t.hintBulletAfter} ·{" "}
        <code className="font-mono">{t.hintBold}</code> · <code className="font-mono">{t.hintItalic}</code>
      </p>
    </div>
  );
});
