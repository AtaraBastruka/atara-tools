"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { DropZone } from "@/components/ui/DropZone";
import { ChoiceGroup } from "@/components/ui/ChoiceGroup";
import { HINT_CLASS, INPUT_CLASS } from "@/components/ui/Field";
import { FilePicker } from "@/components/ui/FilePicker";
import { FileIcon, ResetIcon } from "@/components/ui/icons";
import { Notice } from "@/components/ui/Notice";
import { useElementWidth } from "@/components/ui/useElementWidth";
import { Workspace } from "@/components/ui/Workspace";
import { useLocale, useMessages } from "@/i18n/LocaleProvider";
import {
  buildPdfFileName,
  buildPrintDocument,
  MARGIN_SIZES,
  PAGE_SIZES,
  pageWidthPx,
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
const MARKDOWN_ACCEPT = ".md,.markdown,.txt,text/markdown,text/plain";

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

  async function handleFile(file: File) {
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

  const toolbar = (
    <>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
        <ChoiceGroup
          legend={t.pageSize}
          name="md-page-size"
          options={PAGE_SIZES.map((option) => ({ value: option.id, label: t.pageSizes[option.id] }))}
          value={pageSize}
          onChange={setPageSize}
        />
        <ChoiceGroup
          legend={t.margins}
          name="md-margin"
          options={MARGIN_SIZES.map((option) => ({ value: option.id, label: t.marginSizes[option.id] }))}
          value={margin}
          onChange={setMargin}
        />
        <ChoiceGroup
          legend={t.typeface}
          name="md-typeface"
          options={TYPEFACES.map((option) => ({ value: option, label: t.typefaces[option] }))}
          value={typeface}
          onChange={setTypeface}
        />
        <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
          <FilePicker
            accept={MARKDOWN_ACCEPT}
            inputLabel={t.chooseFileLabel}
            onFile={handleFile}
          >
            {t.openFile}
          </FilePicker>
          {isBlank ? (
            <Button
              onClick={() => {
                setSource(EXAMPLE_MARKDOWN[locale]);
                setFileName(null);
              }}
            >
              {t.loadExample}
            </Button>
          ) : (
            <Button
              onClick={() => {
                setSource("");
                setFileName(null);
              }}
            >
              <ResetIcon />
              {t.clear}
            </Button>
          )}
          <Button variant="primary" onClick={handlePrint} disabled={isBlank}>
            <FileIcon />
            {t.save}
          </Button>
        </div>
      </div>
      <p className={HINT_CLASS}>
        {t.printHintBefore} <strong className="font-medium text-foreground">{t.printDestination}</strong>{" "}
        {t.printHintAfter}
      </p>
      {error ? <Notice tone="error">{t[error]}</Notice> : null}
    </>
  );

  const editor = (
    <div className="flex flex-col gap-2">
      <label htmlFor={sourceId} className="text-sm font-medium">
        {t.markdown}
      </label>
      <textarea
        id={sourceId}
        value={source}
        onChange={(event) => {
          setSource(event.target.value);
          setFileName(null);
        }}
        spellCheck={false}
        rows={16}
        placeholder={t.placeholder}
        className={`${INPUT_CLASS} resize-y p-3 font-mono leading-relaxed lg:min-h-[70dvh]`}
      />
      {fileName ? <span className={HINT_CLASS}>{t.loaded(fileName)}</span> : null}
      <p className={`pt-2 ${HINT_CLASS}`}>{t.safetyNote}</p>
    </div>
  );

  const preview = (
    <>
      <h2 className="text-sm font-medium">{t.preview}</h2>
      <div className="rounded-default border border-border bg-surface p-3 sm:p-4">
        {isBlank ? (
          <p className="py-16 text-center text-sm text-muted-foreground">{t.previewEmpty}</p>
        ) : (
          <PagePreview title={t.previewTitle} srcDoc={previewDocument} pageSize={pageSize} />
        )}
      </div>
      <p className={HINT_CLASS}>{t.textNote}</p>
    </>
  );

  return (
    <DropZone accept={MARKDOWN_ACCEPT} onFile={handleFile} onReject={() => setError("readError")}>
      <Workspace toolbar={toolbar} editor={editor} preview={preview} />
    </DropZone>
  );
}

/**
 * The print document in a frame exactly one page wide, scaled down to the
 * room available. Scaling rather than narrowing keeps the line length the
 * PDF will have, just smaller, the same way CV Builder's preview works.
 */
function PagePreview({ title, srcDoc, pageSize }: { title: string; srcDoc: string; pageSize: PageSize }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const available = useElementWidth(boxRef);
  const width = pageWidthPx(pageSize);
  const scale = available > 0 ? Math.min(1, available / width) : 1;

  return (
    <div ref={boxRef} className="w-full">
      <div
        className="relative mx-auto h-[70dvh] min-h-96 overflow-hidden rounded-sm bg-paper shadow-sm"
        style={{ width: width * scale }}
      >
        <iframe
          title={title}
          srcDoc={srcDoc}
          // sandbox with neither allow-scripts nor allow-same-origin:
          // the preview only ever needs to lay out static markup, and
          // the parser's escaping is not the only thing standing
          // between an untrusted document and this origin.
          sandbox=""
          className="absolute left-0 top-0 origin-top-left border-0 bg-paper"
          style={{ width, height: `${100 / scale}%`, transform: scale < 1 ? `scale(${scale})` : undefined }}
        />
      </div>
    </div>
  );
}
