"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { useLocale, useMessages } from "@/i18n/LocaleProvider";
import {
  buildPdfFileName,
  buildPrintDocument,
  MARGIN_SIZES,
  PAGE_SIZES,
  type MarginSize,
  type PageSize,
  type Typeface,
} from "./document";
import { EXAMPLE_MARKDOWN } from "./example";
import { loadMathStyles } from "./math-assets";
import { renderMarkdown } from "./markdown";
import { mdToPdfMessages } from "./messages";
import { printDocument } from "./print";

const TYPEFACES: ReadonlyArray<Typeface> = ["sans", "serif"];

type ErrorKey = "readError" | "mathError" | "printError";

/**
 * Markdown → PDF. The Markdown is parsed to HTML in ./markdown.ts, styled
 * for paper in ./document.ts, and handed to the browser's own print engine
 * in ./print.ts — which is what makes the text in the PDF real, selectable
 * text rather than a picture of text.
 *
 * Deliberately does not import anything from password-generator/recents —
 * see eslint.config.mjs's `no-restricted-imports` boundary.
 */
export default function MdToPdfTool() {
  const [source, setSource] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [pageSize, setPageSize] = useState<PageSize>("a4");
  const [margin, setMargin] = useState<MarginSize>("normal");
  const [typeface, setTypeface] = useState<Typeface>("sans");
  // A message key rather than text, so an error already on screen follows the locale.
  const [error, setError] = useState<ErrorKey | null>(null);
  const [mathStyles, setMathStyles] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sourceId = useId();
  const locale = useLocale();
  const t = useMessages(mdToPdfMessages);

  const document_ = useMemo(() => renderMarkdown(source), [source]);
  const isBlank = source.trim().length === 0;

  // The document title, and so the browser's suggested filename, comes from
  // the first `# heading`, then the uploaded file's name, then a fallback.
  const title =
    document_.title ?? (fileName ? fileName.replace(/\.(md|markdown|txt)$/i, "") : t.untitled);

  // KaTeX's stylesheet is only fetched once a document actually has math.
  const needsMath = document_.hasMath;
  useEffect(() => {
    if (!needsMath || mathStyles !== null) return;
    let current = true;
    loadMathStyles()
      .then((css) => {
        if (current) setMathStyles(css);
      })
      .catch(() => {
        if (current) setError("mathError");
      });
    return () => {
      current = false;
    };
  }, [needsMath, mathStyles]);

  // The preview is the print document itself, rendered in an iframe with
  // the sheet geometry switched on. Nothing is approximated and nothing is
  // re-styled, so page size, margins and typeface show their real effect —
  // and the app's own CSS cannot reach inside to change the result.
  const previewDocument = useMemo(
    () =>
      buildPrintDocument({
        html: document_.html,
        title,
        pageSize,
        margin,
        typeface,
        preview: true,
        lang: locale,
        mathStyles: needsMath ? (mathStyles ?? "") : "",
      }),
    [document_.html, title, pageSize, margin, typeface, locale, needsMath, mathStyles],
  );

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!file) return;

    setError(null);
    try {
      const text = await file.text();
      setSource(text);
      setFileName(file.name);
    } catch {
      setError("readError");
    }
  }

  async function handlePrint() {
    if (isBlank) return;
    setError(null);
    try {
      await printDocument(
        buildPrintDocument({
          html: document_.html,
          title: buildPdfFileName(title),
          pageSize,
          margin,
          typeface,
          lang: locale,
          mathStyles: needsMath ? (mathStyles ?? (await loadMathStyles())) : "",
        }),
      );
    } catch {
      setError("printError");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label htmlFor={sourceId} className="text-sm font-medium">
            {t.markdown}
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".md,.markdown,.txt,text/markdown,text/plain"
              onChange={handleFileChange}
              className="sr-only"
              tabIndex={-1}
              aria-label={t.chooseFileLabel}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-default border border-border px-3 py-1.5 text-sm transition hover:bg-foreground/5"
            >
              {t.openFile}
            </button>
            {isBlank ? (
              <button
                type="button"
                onClick={() => {
                  setSource(EXAMPLE_MARKDOWN[locale]);
                  setFileName(null);
                }}
                className="rounded-default border border-border px-3 py-1.5 text-sm transition hover:bg-foreground/5"
              >
                {t.loadExample}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSource("");
                  setFileName(null);
                }}
                className="rounded-default border border-border px-3 py-1.5 text-sm transition hover:bg-foreground/5"
              >
                {t.clear}
              </button>
            )}
          </div>
        </div>
        <textarea
          id={sourceId}
          value={source}
          onChange={(event) => {
            setSource(event.target.value);
            setFileName(null);
          }}
          spellCheck={false}
          rows={12}
          placeholder={t.placeholder}
          className="w-full resize-y rounded-default border border-border bg-transparent p-3 font-mono text-sm leading-relaxed outline-none focus:border-accent"
        />
        {fileName ? (
          <span className="text-xs text-foreground/60">{t.loaded(fileName)}</span>
        ) : null}
      </section>

      {error ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {t[error]}
        </p>
      ) : null}

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium">{t.preview}</h2>
        <div className="rounded-default border border-border bg-zinc-100 p-4 dark:bg-zinc-800">
          {isBlank ? (
            <p className="py-12 text-center text-sm text-foreground/50">{t.previewEmpty}</p>
          ) : (
            <iframe
              title={t.previewTitle}
              srcDoc={previewDocument}
              // sandbox with neither allow-scripts nor allow-same-origin:
              // the preview only ever needs to lay out static markup, and
              // the parser's escaping is not the only thing standing
              // between an untrusted document and this origin.
              sandbox=""
              className="h-[36rem] w-full rounded-sm border-0 bg-white shadow-sm"
            />
          )}
        </div>
      </section>

      <div className="flex flex-wrap items-start gap-x-8 gap-y-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium">{t.pageSize}</legend>
          <div className="flex flex-wrap gap-3">
            {PAGE_SIZES.map((option) => (
              <label key={option.id} className="flex items-center gap-1.5 text-sm">
                <input
                  type="radio"
                  name="md-page-size"
                  checked={pageSize === option.id}
                  onChange={() => setPageSize(option.id)}
                />
                {t.pageSizes[option.id]}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium">{t.margins}</legend>
          <div className="flex flex-wrap gap-3">
            {MARGIN_SIZES.map((option) => (
              <label key={option.id} className="flex items-center gap-1.5 text-sm">
                <input
                  type="radio"
                  name="md-margin"
                  checked={margin === option.id}
                  onChange={() => setMargin(option.id)}
                />
                {t.marginSizes[option.id]}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium">{t.typeface}</legend>
          <div className="flex flex-wrap gap-3">
            {TYPEFACES.map((option) => (
              <label key={option} className="flex items-center gap-1.5 text-sm">
                <input
                  type="radio"
                  name="md-typeface"
                  checked={typeface === option}
                  onChange={() => setTypeface(option)}
                />
                {t.typefaces[option]}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handlePrint}
            disabled={isBlank}
            className="rounded-default bg-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t.save}
          </button>
          <span className="text-xs text-foreground/60">
            {t.printHintBefore}{" "}
            <strong className="font-medium">{t.printDestination}</strong> {t.printHintAfter}
          </span>
        </div>
        <p className="text-xs text-foreground/50">{t.textNote}</p>
      </div>

      <p className="text-xs text-foreground/50">{t.safetyNote}</p>
    </div>
  );
}
