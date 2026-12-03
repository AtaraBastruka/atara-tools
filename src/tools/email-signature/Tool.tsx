"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { DropZone } from "@/components/ui/DropZone";
import { ChoiceGroup } from "@/components/ui/ChoiceGroup";
import { Field, HINT_CLASS, INPUT_CLASS } from "@/components/ui/Field";
import { FitToWidth } from "@/components/ui/FitToWidth";
import { FilePicker } from "@/components/ui/FilePicker";
import { CopyIcon, DownloadIcon, ResetIcon } from "@/components/ui/icons";
import { Notice } from "@/components/ui/Notice";
import { Workspace } from "@/components/ui/Workspace";
import { useLocale, useMessages } from "@/i18n/LocaleProvider";
import { messages } from "./messages";
import {
  type BackdropMode,
  BARE_BACKDROPS,
  type BareSurface,
  BRAND_COLUMN_WIDTH,
  brandColumnWidth,
  buildSignatureHtml,
  clampLogoWidth,
  DEFAULT_ACCENT,
  DEFAULT_BACKGROUND,
  derivePalette,
  EMPTY_SIGNATURE,
  EXAMPLE_SIGNATURES,
  isBlank,
  MAX_LOGO_WIDTH,
  MIN_LOGO_WIDTH,
  normalizeHex,
  resolveLogoSrc,
  type SignatureData,
} from "./signature";
import {
  buildPngFileName,
  loadLogoImage,
  renderSignatureBlob,
  signatureCanvasWidth,
  triggerDownload,
} from "./render";

const LOGO_ACCEPT = "image/png,image/jpeg,image/svg+xml,image/webp";
const PNG_SCALES = [1, 2, 3] as const;
type PngScale = (typeof PNG_SCALES)[number];

const BACKDROP_OPTIONS: {
  id: BackdropMode;
  label: "boxedLabel" | "bareLabel";
  hint: "boxedHint" | "bareHint";
}[] = [
  { id: "boxed", label: "boxedLabel", hint: "boxedHint" },
  { id: "bare", label: "bareLabel", hint: "bareHint" },
];

const SURFACE_LABELS: Record<BareSurface, "surfaceLight" | "surfaceDark"> = {
  light: "surfaceLight",
  dark: "surfaceDark",
};

const BARE_SURFACES: BareSurface[] = ["light", "dark"];

interface Feedback {
  kind: "status" | "error";
  message: string;
  /** The signature markup this message described, so edits retire it. */
  forHtml: string;
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
}) {
  const t = useMessages(messages);
  const normalized = normalizeHex(value);

  // Two controls share one caption, so this is a labelled group rather
  // than a <label> — a wrapping label would name both inputs identically
  // and drag the error text into both accessible names.
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium" aria-hidden="true">
        {label}
      </span>
      <span className="flex items-center gap-2">
        <input
          type="color"
          aria-label={t.colorPicker(label)}
          value={normalized ?? "#000000"}
          onChange={(event) => onChange(event.target.value)}
          className="h-9 w-12 shrink-0 cursor-pointer rounded-default border border-input bg-background p-1 pointer-coarse:h-11"
        />
        <input
          type="text"
          aria-label={label}
          aria-invalid={normalized === null}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          spellCheck={false}
          className={`${INPUT_CLASS} font-mono`}
        />
      </span>
      {normalized ? null : (
        <span className="text-xs text-danger">{t.notHex}</span>
      )}
    </div>
  );
}

/**
 * Email signature builder. Two exports over one model: email-safe HTML
 * (see ./signature.ts) and a canvas PNG (see ./render.ts). The preview
 * below renders the *exact* HTML string that "Copy signature" produces,
 * so there is no prettier preview-only code path to drift out of sync.
 *
 * Fully local: the logo file is read with FileReader, never uploaded, and
 * nothing — not the details, not the colours — is persisted anywhere.
 * Deliberately does not import password-generator/recents; see
 * eslint.config.mjs's `no-restricted-imports` boundary.
 */
export default function EmailSignatureTool() {
  const locale = useLocale();
  const t = useMessages(messages);
  const example = EXAMPLE_SIGNATURES[locale];
  const [data, setData] = useState<SignatureData>(EMPTY_SIGNATURE);
  const [backgroundInput, setBackgroundInput] = useState(DEFAULT_BACKGROUND);
  const [accentInput, setAccentInput] = useState(DEFAULT_ACCENT);
  const [logoFileName, setLogoFileName] = useState<string | null>(null);
  const [scale, setScale] = useState<PngScale>(2);
  const [transparentMargin, setTransparentMargin] = useState(true);
  const [mode, setMode] = useState<BackdropMode>("boxed");
  const [bareSurface, setBareSurface] = useState<BareSurface>("light");
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  // Boxed, contrast derives against the card the user painted. Bare,
  // there is no card, so it derives against the body colour the
  // signature will land on — a colour we never paint, only read.
  const contrastAgainst =
    mode === "boxed"
      ? (normalizeHex(backgroundInput) ?? DEFAULT_BACKGROUND)
      : BARE_BACKDROPS[bareSurface];

  const palette = useMemo(
    () => derivePalette(contrastAgainst, normalizeHex(accentInput) ?? DEFAULT_ACCENT),
    [contrastAgainst, accentInput],
  );

  const html = useMemo(
    () => buildSignatureHtml(data, palette, mode, locale),
    [data, palette, mode, locale],
  );
  const logoSrc = resolveLogoSrc(data);
  const usesInlineLogo = logoSrc !== null && logoSrc.startsWith("data:");
  const blank = isBlank(data);
  const pngWidth = signatureCanvasWidth(
    mode,
    brandColumnWidth(logoSrc ? data.logoWidth : null),
  );

  // Feedback is stamped with the signature it described, so any edit
  // retires it by derivation. Clearing it from an effect instead would
  // mean a second render pass on every keystroke.
  const activeFeedback = feedback && feedback.forHtml === html ? feedback : null;

  function setStatus(message: string, forHtml: string) {
    setFeedback({ kind: "status", message, forHtml });
  }

  function setError(message: string, forHtml: string) {
    setFeedback({ kind: "error", message, forHtml });
  }

  function update<K extends keyof SignatureData>(key: K, value: SignatureData[K]) {
    setData((previous) => ({ ...previous, [key]: value }));
  }

  function handleLogoFile(file: File) {
    setFeedback(null);
    const reader = new FileReader();
    reader.onload = () => {
      update("logoDataUrl", typeof reader.result === "string" ? reader.result : null);
      setLogoFileName(file.name);
    };
    reader.onerror = () =>
      setError(t.fileReadFailed, html);
    reader.readAsDataURL(file);
  }

  async function handleCopySignature() {
    const target = html;
    try {
      // Writing text/html puts the rendered signature on the clipboard so
      // it can be pasted straight into a Gmail/Outlook composer. Clients
      // and browsers without ClipboardItem fall back to the raw markup.
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/html": new Blob([html], { type: "text/html" }),
            "text/plain": new Blob([html], { type: "text/plain" }),
          }),
        ]);
      } else {
        await navigator.clipboard.writeText(html);
      }
      setStatus(t.signatureCopied, target);
    } catch {
      setError(t.signatureCopyFailed, target);
    }
  }

  async function handleCopyHtml() {
    const target = html;
    try {
      await navigator.clipboard.writeText(target);
      setStatus(t.htmlCopied, target);
    } catch {
      setError(t.htmlCopyFailed, target);
    }
  }

  async function handleDownloadPng() {
    const target = html;
    try {
      const logo = logoSrc ? await loadLogoImage(logoSrc) : null;
      if (logoSrc && !logo) {
        setError(t.logoLoadFailed, target);
        return;
      }
      const blob = await renderSignatureBlob(
        data,
        palette,
        logo,
        scale,
        transparentMargin,
        mode,
        locale,
      );
      triggerDownload(blob, buildPngFileName(data.fullName));
      setStatus(t.pngDownloaded(scale), target);
    } catch {
      setError(t.pngFailed, target);
    }
  }

  const toolbar = (
    <>
      {/*
        Two groups, because the two exports have different options and
        mixing them read as "why doesn't the preview change when I click
        3×?". The scale and edge settings only ever affect the
        downloaded file — the preview is always the HTML version.
      */}
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:gap-x-8">
        <fieldset className="flex flex-col">
          <legend className="pb-2 text-xs font-medium text-muted-foreground">
            {t.pasteLegend}
          </legend>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary" disabled={blank} onClick={handleCopySignature}>
              <CopyIcon />
              {t.copySignature}
            </Button>
            <Button disabled={blank} onClick={handleCopyHtml}>
              {t.copyHtml}
            </Button>
          </div>
        </fieldset>

        <fieldset className="flex min-w-0 flex-col sm:max-w-sm">
          <legend className="pb-2 text-xs font-medium text-muted-foreground">
            {t.downloadLegend}
          </legend>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Button disabled={blank} onClick={handleDownloadPng}>
              <DownloadIcon />
              {t.downloadPng}
            </Button>
            <ChoiceGroup
              legend={t.pngScale}
              hideLegend
              name="signature-png-scale"
              options={PNG_SCALES.map((option) => ({ value: option, label: `${option}×` }))}
              value={scale}
              onChange={setScale}
            />
            {mode === "boxed" ? (
              <Checkbox
                label={t.transparentEdges}
                checked={transparentMargin}
                onChange={(event) => setTransparentMargin(event.target.checked)}
              />
            ) : null}
          </div>
          <p className={`pt-2 ${HINT_CLASS}`}>
            {t.exportSize(scale, scale * pngWidth, pngWidth)}{" "}
            {mode === "boxed"
              ? transparentMargin
                ? t.cornersTransparent
                : t.cornersFilled
              : t.bareTransparent}
          </p>
        </fieldset>
        {blank ? null : (
          <Button onClick={() => setData(EMPTY_SIGNATURE)} className="self-start sm:ml-auto">
            <ResetIcon />
            {t.clearAll}
          </Button>
        )}
      </div>
      {activeFeedback ? (
        <Notice tone={activeFeedback.kind === "error" ? "error" : "success"}>{activeFeedback.message}</Notice>
      ) : null}
    </>
  );

  const editor = (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-5">
        <ChoiceGroup
          legend={t.backdrop}
          name="signature-backdrop"
          options={BACKDROP_OPTIONS.map((option) => ({
            value: option.id,
            label: t[option.label],
            description: t[option.hint],
          }))}
          value={mode}
          onChange={setMode}
        />

        <div className="grid gap-5 sm:grid-cols-2">
          {mode === "boxed" ? (
            <ColorField
              label={t.backgroundColor}
              value={backgroundInput}
              onChange={setBackgroundInput}
            />
          ) : (
            <ChoiceGroup
              legend={t.sitsOn}
              name="signature-bare-surface"
              options={BARE_SURFACES.map((option) => ({ value: option, label: t[SURFACE_LABELS[option]] }))}
              value={bareSurface}
              onChange={setBareSurface}
              hint={t.sitsOnHint}
            />
          )}
          <ColorField label={t.accentColor} value={accentInput} onChange={setAccentInput} />
        </div>

        <p className={HINT_CLASS}>{t.derivedNote}</p>
      </section>

      <section className="grid gap-5 sm:grid-cols-2">
        <Field label={t.fullName}>
          <input
            type="text"
            value={data.fullName}
            placeholder={example.fullName}
            onChange={(event) => update("fullName", event.target.value)}
            className={INPUT_CLASS}
          />
        </Field>
        <Field label={t.role} hint={t.roleHint}>
          <input
            type="text"
            value={data.role}
            placeholder={example.role}
            onChange={(event) => update("role", event.target.value)}
            className={INPUT_CLASS}
          />
        </Field>
        <Field label={t.phone}>
          <input
            type="tel"
            value={data.phone}
            placeholder={example.phone}
            onChange={(event) => update("phone", event.target.value)}
            className={INPUT_CLASS}
          />
        </Field>
        <Field label={t.email} hint={t.optional}>
          <input
            type="email"
            value={data.email}
            placeholder={example.email}
            onChange={(event) => update("email", event.target.value)}
            className={INPUT_CLASS}
          />
        </Field>
        <Field label={t.address} hint={t.addressHint}>
          <textarea
            rows={2}
            value={data.address}
            placeholder={example.address}
            onChange={(event) => update("address", event.target.value)}
            className={INPUT_CLASS}
          />
        </Field>
        <Field label={t.links} hint={t.linksHint}>
          <textarea
            rows={3}
            value={data.links}
            placeholder={example.links}
            onChange={(event) => update("links", event.target.value)}
            spellCheck={false}
            className={INPUT_CLASS}
          />
        </Field>
      </section>

      <section className="grid gap-5 sm:grid-cols-2">
        <Field label={t.company} hint={t.companyHint}>
          <input
            type="text"
            value={data.company}
            placeholder={example.company}
            onChange={(event) => update("company", event.target.value)}
            className={INPUT_CLASS}
          />
        </Field>
        <Field label={t.tagline} hint={t.taglineHint}>
          <input
            type="text"
            value={data.tagline}
            placeholder={example.tagline}
            onChange={(event) => update("tagline", event.target.value)}
            className={INPUT_CLASS}
          />
        </Field>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">{t.logoFile}</span>
          <div className="flex flex-wrap items-center gap-2">
            <FilePicker
              accept={LOGO_ACCEPT}
              inputLabel={t.chooseLogoFile}
              onFile={handleLogoFile}
            >
              {data.logoDataUrl ? t.changeLogo : t.chooseLogo}
            </FilePicker>
            {data.logoDataUrl ? (
              <Button
                variant="ghost"
                onClick={() => {
                  update("logoDataUrl", null);
                  setLogoFileName(null);
                }}
              >
                {t.removeLogo}
              </Button>
            ) : null}
            {logoFileName ? (
              <span className="min-w-0 truncate text-xs text-muted-foreground">{logoFileName}</span>
            ) : null}
          </div>
          <span className={HINT_CLASS}>{t.logoFileHint}</span>
        </div>

        <Field
          label={t.logoUrl}
          hint={t.logoUrlHint}
        >
          <input
            type="url"
            value={data.logoUrl}
            onChange={(event) => update("logoUrl", event.target.value)}
            placeholder="https://example.com/logo.png"
            spellCheck={false}
            className={INPUT_CLASS}
          />
        </Field>

        <Field
          label={t.logoWidth(clampLogoWidth(data.logoWidth))}
          hint={
            logoSrc && clampLogoWidth(data.logoWidth) > BRAND_COLUMN_WIDTH
              ? t.logoWidened(pngWidth)
              : t.logoWidensPast(BRAND_COLUMN_WIDTH)
          }
        >
          <input
            type="range"
            min={MIN_LOGO_WIDTH}
            max={MAX_LOGO_WIDTH}
            step={2}
            value={clampLogoWidth(data.logoWidth)}
            onChange={(event) => update("logoWidth", Number(event.target.value))}
            className="w-full accent-accent pointer-coarse:min-h-11"
          />
        </Field>
      </section>

      {/*
        Only the part the footer does not already cover. "Nothing is
        uploaded" is the site-wide promise; that reloading destroys work
        you have not downloaded is specific to this tool.
      */}
      <p className={HINT_CLASS}>{t.reloadWarning}</p>
    </div>
  );

  const preview = (
    <>
      <h2 className="text-sm font-semibold">{t.preview}</h2>
      <div
        className={`rounded-default border border-border p-4 ${blank ? "bg-surface" : "bg-paper"}`}
        // In bare mode the signature has no card of its own, so the
        // preview surface has to be the body colour it is being
        // designed against — otherwise you are judging contrast
        // against a background the recipient will never see. Boxed, it
        // is a white email body (bg-paper), whatever the site theme.
        style={
          !blank && mode === "bare" ? { backgroundColor: BARE_BACKDROPS[bareSurface] } : undefined
        }
      >
        {/*
          The preview is the generated markup itself, not a React
          re-implementation of it — what you see is byte-for-byte what
          gets copied. The HTML is built from this user's own input in
          this user's own browser (every value escaped in
          signature.ts, every colour and URL validated), and it is
          never persisted or shared.
        */}
        {blank ? (
          <div className="flex min-h-40 flex-col items-center justify-center gap-3 p-8 text-center">
            <p className="text-sm text-muted-foreground">{t.blankPreview}</p>
            <Button onClick={() => setData(example)}>{t.loadExample}</Button>
          </div>
        ) : (
          // Scaled down rather than scrolled when the pane is narrower than
          // the signature, so the whole of it is always in view.
          <FitToWidth>
            <div dangerouslySetInnerHTML={{ __html: html }} />
          </FitToWidth>
        )}
      </div>
      <section className="flex flex-col gap-2 rounded-default border border-border bg-surface p-4 text-xs text-muted-foreground">
        <p className="font-medium text-foreground">{t.clientsHeading}</p>
        <p>
          {t.htmlNoteBefore}
          <code>border-radius</code>
          {t.htmlNoteAfter}
        </p>
        <p>{t.pngNote}</p>
        {usesInlineLogo ? (
          <p className="text-warning">
            {t.inlineLogoBefore}
            <code>data:</code>
            {t.inlineLogoAfter}
          </p>
        ) : null}
      </section>
    </>
  );

  return (
    <DropZone
      accept={LOGO_ACCEPT}
      onFile={handleLogoFile}
      onReject={() => setError(t.fileReadFailed, html)}
      label={t.dropLogo}
    >
      <Workspace toolbar={toolbar} editor={editor} preview={preview} />
    </DropZone>
  );
}
