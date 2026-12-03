/**
 * Estimates where the printed PDF will break pages, so the on-screen
 * preview (one continuous sheet) can mark them and count the pages.
 *
 * Browsers decide page breaks only when printing, so the preview simulates
 * the same rules the print stylesheet sets (see templates/shared.ts):
 * blocks marked unbreakable move whole to the next page, and a block that
 * must stay with the next one (a section heading, a job's heading) moves
 * with it. It is an estimate — the print dialog is the final word — but it
 * answers the question people actually have: "is this still one page?"
 */

import type { PageGeometry } from "./document";

export interface Block {
  top: number;
  bottom: number;
  /** Must share a page with the block after it. */
  keepWithNext: boolean;
}

/** Sub-pixel slack so rounding never forces a break. */
const EPSILON = 0.5;

/**
 * Returns the y positions (in the preview document's coordinates) where
 * each new page begins. An empty array means everything fits on one page.
 */
export function estimatePageBreaks(blocks: readonly Block[], geometry: PageGeometry): number[] {
  const contentHeight = geometry.height - geometry.margins.top - geometry.margins.bottom;
  if (contentHeight <= 0) return [];

  const breaks: number[] = [];
  let pageStart = geometry.margins.top;
  let pageEnd = pageStart + contentHeight;

  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index];
    if (block.bottom <= pageEnd + EPSILON) continue;

    // Walk back over the blocks that must travel with this one, but never
    // past the top of the current page (that chain can't fit anywhere).
    let first = index;
    while (first > 0 && blocks[first - 1].keepWithNext && blocks[first - 1].top > pageStart + EPSILON) {
      first -= 1;
    }

    let breakAt = blocks[first].top;
    // A block taller than a whole page gets split; so does anything already
    // sitting at the top of the page. Either way, advance a full page.
    if (breakAt <= pageStart + EPSILON) breakAt = pageEnd;

    breaks.push(breakAt);
    pageStart = breakAt;
    pageEnd = breakAt + contentHeight;
    // Re-check from the first moved block against the new page.
    index = first - 1;
  }

  return breaks;
}

/** Reads the blocks out of a rendered preview document. */
export function measureBlocks(doc: Document): Block[] {
  const scrollTop = doc.defaultView?.scrollY ?? 0;
  return Array.from(doc.querySelectorAll<HTMLElement>(".cv-unit, .cv-rich li, .cv-rich p")).map((element) => {
    const rect = element.getBoundingClientRect();
    return {
      top: rect.top + scrollTop,
      bottom: rect.bottom + scrollTop,
      keepWithNext: element.classList.contains("cv-keep"),
    };
  });
}
