"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useMessages } from "@/i18n/LocaleProvider";
import type { CvParts, PageGeometry } from "../document";
import { cvMessages } from "../messages";
import { estimatePageBreaks, measureBlocks, nextPreviewWidth } from "../preview-pages";

/**
 * An empty shell document, loaded once. Each update then rewrites its
 * <style> and <body> in place instead of swapping srcdoc — a fresh srcdoc
 * reloads the frame, which flashes and throws away the measured height on
 * every keystroke.
 *
 * sandbox="allow-same-origin" WITHOUT allow-scripts: this page needs to
 * read the frame's layout to size it and estimate page breaks, but nothing
 * inside the frame can ever run script — not a <script>, not an onerror
 * attribute — whatever ends up in the markup.
 */
// The frame is always sized to its whole document, so it never needs to
// scroll; hiding overflow stops a scrollbar from eating into the page width.
const SHELL =
  '<!doctype html><html><head><meta charset="utf-8"><style>html{overflow:hidden}</style><style id="cv-style"></style></head><body></body></html>';

interface Layout {
  height: number;
  breaks: number[];
}

function measure(doc: Document, geometry: PageGeometry): Layout {
  return {
    height: Math.max(geometry.height, doc.documentElement.scrollHeight),
    breaks: estimatePageBreaks(measureBlocks(doc), geometry),
  };
}

export const Preview = memo(function Preview({
  parts,
  stale,
}: {
  parts: CvParts;
  /** True while the preview lags behind the editor (deferred render). */
  stale: boolean;
}) {
  const t = useMessages(cvMessages).preview;
  const frameRef = useRef<HTMLIFrameElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  // Read only from callbacks, so the measuring callback stays stable while
  // `parts` (and with it a fresh geometry object) changes on every edit.
  const geometryRef = useRef(parts.geometry);
  const [frameReady, setFrameReady] = useState(false);
  const [layout, setLayout] = useState<Layout>({ height: parts.geometry.height, breaks: [] });
  const [availableWidth, setAvailableWidth] = useState(0);
  const { geometry } = parts;

  const remeasure = useCallback(() => {
    const doc = frameRef.current?.contentDocument;
    // A frame inside a display:none panel has no layout to measure yet;
    // the ResizeObserver below re-runs this once the panel is shown.
    if (!doc?.body || !doc.body.offsetWidth) return;
    const next = measure(doc, geometryRef.current);
    setLayout((previous) =>
      previous.height === next.height && previous.breaks.join() === next.breaks.join() ? previous : next,
    );
  }, []);

  // Write the latest CV into the frame, then measure on the next frame.
  useEffect(() => {
    geometryRef.current = parts.geometry;
    const doc = frameRef.current?.contentDocument;
    if (!frameReady || !doc) return;

    doc.documentElement.lang = parts.language;
    doc.title = parts.title;
    const style = doc.getElementById("cv-style");
    if (style) style.textContent = parts.css;
    doc.body.innerHTML = parts.body;

    const handle = requestAnimationFrame(remeasure);
    return () => cancelAnimationFrame(handle);
  }, [frameReady, parts, remeasure]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      setAvailableWidth((current) => nextPreviewWidth(current, entry.contentRect.width));
      remeasure();
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [remeasure]);

  const pages = layout.breaks.length + 1;
  const scale = availableWidth > 0 ? Math.min(1, availableWidth / geometry.width) : 1;

  return (
    <div ref={viewportRef} className="flex w-full flex-col gap-2">
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {t.pageCount(pages)}
        {pages > 1 ? t.breaksHint : ""}
      </p>
      <div
        className="relative mx-auto"
        style={{ width: geometry.width * scale, height: layout.height * scale }}
      >
        <div
          className={`absolute left-0 top-0 origin-top-left bg-paper shadow-[0_1px_3px_rgb(0_0_0/0.12),0_8px_24px_-12px_rgb(0_0_0/0.25)] transition-opacity duration-200 motion-reduce:transition-none ${
            stale ? "opacity-80" : "opacity-100"
          }`}
          style={{ width: geometry.width, height: layout.height, transform: `scale(${scale})` }}
        >
          <iframe
            ref={frameRef}
            title={t.frameTitle}
            srcDoc={SHELL}
            sandbox="allow-same-origin"
            onLoad={() => setFrameReady(true)}
            className="block size-full border-0"
          />
          {layout.breaks.map((y, index) => (
            <div
              key={y}
              aria-hidden="true"
              // Drawn on the always-white page, so these colours must not
              // follow the site theme the way the tokens do.
              // eslint-disable-next-line no-restricted-syntax
              className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-rose-600/70"
              style={{ top: y }}
            >
              {/* eslint-disable-next-line no-restricted-syntax -- on the white page, see above */}
              <span className="absolute right-2 top-1 rounded bg-rose-600 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                {t.pageMarker(index + 2)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});
