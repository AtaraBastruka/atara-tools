import { describe, expect, it } from "vitest";
import type { PageGeometry } from "../document";
import { estimatePageBreaks, nextPreviewWidth, type Block } from "../preview-pages";

// A tiny page: 100px tall with 10px margins → 80px of content per page,
// starting at y = 10 on the continuous preview sheet.
const PAGE: PageGeometry = { width: 100, height: 100, margins: { top: 10, right: 10, bottom: 10, left: 10 } };

const block = (top: number, height: number, keepWithNext = false): Block => ({
  top,
  bottom: top + height,
  keepWithNext,
});

describe("estimatePageBreaks", () => {
  it("reports no breaks when everything fits", () => {
    expect(estimatePageBreaks([block(10, 30), block(40, 50)], PAGE)).toEqual([]);
  });

  it("moves a block that would straddle the page edge to the next page", () => {
    // Content area ends at y = 90; the second block runs to 95.
    expect(estimatePageBreaks([block(10, 50), block(60, 35)], PAGE)).toEqual([60]);
  });

  it("carries a heading along with the block it must stay with", () => {
    const blocks = [block(10, 50), block(60, 12, true), block(72, 20)];
    expect(estimatePageBreaks(blocks, PAGE)).toEqual([60]);
  });

  it("splits a block taller than a whole page instead of looping forever", () => {
    expect(estimatePageBreaks([block(10, 200)], PAGE)).toEqual([90, 170]);
  });

  it("does not drag a keep-together chain back past the top of the page", () => {
    const blocks = [block(10, 20, true), block(30, 20, true), block(50, 45)];
    // The whole chain cannot fit on any page; it breaks rather than spinning.
    const breaks = estimatePageBreaks(blocks, PAGE);
    expect(breaks.length).toBeGreaterThan(0);
    expect(breaks[0]).toBeGreaterThan(10);
  });
});

describe("nextPreviewWidth", () => {
  it("narrows at once, so the page never overflows", () => {
    expect(nextPreviewWidth(600, 585)).toBe(585);
    expect(nextPreviewWidth(600, 0)).toBe(0);
  });

  it("ignores widening by a scrollbar's width, which would loop", () => {
    expect(nextPreviewWidth(585, 600)).toBe(585);
  });

  it("follows a real widening, and the first measurement", () => {
    expect(nextPreviewWidth(585, 700)).toBe(700);
    expect(nextPreviewWidth(0, 600)).toBe(600);
  });
});
