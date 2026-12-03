/**
 * Pure text edits behind the rich-text field's toolbar and keyboard
 * shortcuts. Each returns the range to replace, the text to put there and
 * the selection to leave afterwards; the component applies it through the
 * browser's own editing command so the change lands on the native undo
 * stack (Ctrl/Cmd+Z keeps working).
 */

export interface TextEdit {
  start: number;
  end: number;
  insert: string;
  selectStart: number;
  selectEnd: number;
}

const BULLET_PREFIX = /^(\s*)(?:[-*•·▪◦‣–])\s+/;

function lineBounds(value: string, start: number, end: number) {
  const lineStart = value.lastIndexOf("\n", start - 1) + 1;
  const next = value.indexOf("\n", end);
  return { lineStart, lineEnd: next === -1 ? value.length : next };
}

/**
 * Wraps the selection in `marker` (`**` bold, `*` italic), or unwraps it
 * if it is already wrapped. Whitespace a double-click picked up at either
 * end stays outside the markers — `** word**` would not render as bold.
 * With nothing selected, inserts a placeholder and selects it for typing.
 */
export function wrapEdit(
  value: string,
  start: number,
  end: number,
  marker: string,
  placeholder: string,
): TextEdit {
  const size = marker.length;
  if (value.slice(start - size, start) === marker && value.slice(end, end + size) === marker) {
    const inner = value.slice(start, end);
    return {
      start: start - size,
      end: end + size,
      insert: inner,
      selectStart: start - size,
      selectEnd: end - size,
    };
  }

  const selected = value.slice(start, end);
  const lead = /^\s*/.exec(selected)?.[0] ?? "";
  const trail = /\s*$/.exec(selected.slice(lead.length))?.[0] ?? "";
  const core = selected.slice(lead.length, selected.length - trail.length) || placeholder;
  const innerStart = start + lead.length + size;

  return {
    start,
    end,
    insert: `${lead}${marker}${core}${marker}${trail}`,
    selectStart: innerStart,
    selectEnd: innerStart + core.length,
  };
}

/** Turns the selected lines into bullets, or back into plain lines if they all are. */
export function toggleBulletsEdit(value: string, start: number, end: number): TextEdit {
  const { lineStart, lineEnd } = lineBounds(value, start, end);
  const lines = value.slice(lineStart, lineEnd).split("\n");
  const content = lines.filter((line) => line.trim());
  const allBulleted = content.length > 0 && content.every((line) => BULLET_PREFIX.test(line));

  const next = lines.map((line) => {
    if (allBulleted) return line.replace(BULLET_PREFIX, "$1");
    if (!line.trim()) return lines.length === 1 ? "- " : line;
    return BULLET_PREFIX.test(line) ? line : `- ${line.trimStart()}`;
  });
  const insert = next.join("\n");

  return {
    start: lineStart,
    end: lineEnd,
    insert,
    selectStart: lines.length === 1 ? lineStart + insert.length : lineStart,
    selectEnd: lineStart + insert.length,
  };
}

/** Wraps the selection as a link and selects the URL part, ready to paste over. */
export function linkEdit(value: string, start: number, end: number, placeholder = "link text"): TextEdit {
  const label = value.slice(start, end).trim() || placeholder;
  const url = "https://";
  const insert = `[${label}](${url})`;
  const urlStart = start + label.length + 3;
  return { start, end, insert, selectStart: urlStart, selectEnd: urlStart + url.length };
}

/**
 * Enter inside a bullet: start the next bullet. Enter on an empty bullet:
 * drop its marker and end the list, like every word processor. Returns
 * null when Enter should behave normally.
 */
export function continueListEdit(value: string, caret: number): TextEdit | null {
  const { lineStart, lineEnd } = lineBounds(value, caret, caret);
  const before = value.slice(lineStart, caret);
  const prefix = BULLET_PREFIX.exec(before);
  if (!prefix) return null;

  const rest = before.slice(prefix[0].length);
  if (!rest.trim() && !value.slice(caret, lineEnd).trim()) {
    return { start: lineStart, end: lineEnd, insert: "", selectStart: lineStart, selectEnd: lineStart };
  }

  const insert = `\n${prefix[1]}- `;
  return { start: caret, end: caret, insert, selectStart: caret + insert.length, selectEnd: caret + insert.length };
}
