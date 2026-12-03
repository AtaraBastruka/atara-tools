"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { DropPrompt, DropZone } from "@/components/ui/DropZone";
import { ChoiceGroup } from "@/components/ui/ChoiceGroup";
import { HINT_CLASS } from "@/components/ui/Field";
import { FilePicker } from "@/components/ui/FilePicker";
import { DownloadIcon } from "@/components/ui/icons";
import { Notice } from "@/components/ui/Notice";
import { useMessages } from "@/i18n/LocaleProvider";
import {
  buildDownloadFileName,
  DEFAULT_FORMAT,
  DEFAULT_SCALE,
  mimeTypeForFormat,
  OUTPUT_FORMATS,
  parseSvgIntrinsicSize,
  rasterizeSvgToBlob,
  readSvgTextFromFile,
  resolveOutputSize,
  SCALE_PRESETS,
  triggerDownload,
  type OutputFormat,
  type ScalePreset,
  type SvgIntrinsicSize,
} from "./convert";
import { svgConvertMessages } from "./messages";

const SVG_ACCEPT = "image/svg+xml,.svg";

const FORMAT_CHOICES = OUTPUT_FORMATS.map((option) => ({ value: option.id, label: option.label }));
const SCALE_CHOICES = SCALE_PRESETS.map((preset) => ({ value: preset, label: `${preset}×` }));

interface LoadedSvg {
  text: string;
  url: string;
  fileName: string;
  intrinsic: SvgIntrinsicSize;
}

/**
 * Client-side SVG → PNG/WebP conversion. Selecting a file never leaves
 * this component: there is no upload, no localStorage, and no in-memory
 * history beyond the currently-loaded SVG. Deliberately does not import
 * anything from password-generator/recents — see eslint.config.mjs's
 * `no-restricted-imports` boundary.
 */
export default function SvgConvertTool() {
  const [loaded, setLoaded] = useState<LoadedSvg | null>(null);
  const [format, setFormat] = useState<OutputFormat>(DEFAULT_FORMAT);
  const [scale, setScale] = useState<ScalePreset>(DEFAULT_SCALE);
  const [error, setError] = useState<"readError" | "convertError" | null>(null);
  const [downloaded, setDownloaded] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewGenRef = useRef(0);
  const t = useMessages(svgConvertMessages);

  const outputSize = loaded ? resolveOutputSize(loaded.intrinsic, scale) : null;
  const outputWidth = outputSize?.width;
  const outputHeight = outputSize?.height;
  const outputMimeType = mimeTypeForFormat(format);

  useEffect(() => {
    const url = loaded?.url;
    if (!url) return;
    return () => URL.revokeObjectURL(url);
  }, [loaded?.url]);

  useEffect(() => {
    if (!loaded || outputWidth == null || outputHeight == null) return;

    let cancelled = false;
    const generation = ++previewGenRef.current;

    rasterizeSvgToBlob(loaded.text, outputWidth, outputHeight, outputMimeType)
      .then((blob) => {
        if (cancelled || generation !== previewGenRef.current) return;
        const nextUrl = URL.createObjectURL(blob);
        setPreviewUrl((previous) => {
          if (previous) URL.revokeObjectURL(previous);
          return nextUrl;
        });
      })
      .catch(() => {
        if (cancelled || generation !== previewGenRef.current) return;
        setPreviewUrl((previous) => {
          if (previous) URL.revokeObjectURL(previous);
          return null;
        });
      });

    return () => {
      cancelled = true;
      previewGenRef.current += 1;
      setPreviewUrl((previous) => {
        if (previous) URL.revokeObjectURL(previous);
        return null;
      });
    };
  }, [loaded, outputWidth, outputHeight, outputMimeType]);

  async function handleFile(file: File) {
    setError(null);
    try {
      const text = await readSvgTextFromFile(file);
      const url = URL.createObjectURL(file);
      setLoaded({
        text,
        url,
        fileName: file.name,
        intrinsic: parseSvgIntrinsicSize(text),
      });
      setDownloaded(false);
    } catch {
      setError("readError");
    }
  }

  async function handleDownload() {
    if (!loaded || !outputSize) return;
    try {
      const blob = await rasterizeSvgToBlob(
        loaded.text,
        outputSize.width,
        outputSize.height,
        outputMimeType,
      );
      triggerDownload(blob, buildDownloadFileName(loaded.fileName, outputMimeType));
      setDownloaded(true);
    } catch {
      setError("convertError");
    }
  }

  return (
    <DropZone
      accept={SVG_ACCEPT}
      onFile={handleFile}
      onReject={() => setError("readError")}
      className="flex flex-col gap-6"
    >
      {loaded ? (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">SVG</span>
          <div className="flex flex-wrap items-center gap-3">
            <FilePicker accept={SVG_ACCEPT} inputLabel={t.chooseFileLabel} onFile={handleFile}>
              {t.chooseAnother}
            </FilePicker>
            <span className="min-w-0 truncate text-sm text-muted-foreground">{loaded.fileName}</span>
          </div>
        </div>
      ) : null}

      {error ? <Notice tone="error">{t[error]}</Notice> : null}

      {loaded && outputSize ? (
        <>
          <div className="flex flex-wrap gap-x-8 gap-y-5">
            <ChoiceGroup
              legend={t.format}
              name="svg-output-format"
              options={FORMAT_CHOICES}
              value={format}
              onChange={(next) => {
                setFormat(next);
                setDownloaded(false);
              }}
            />
            <ChoiceGroup
              legend={t.scale}
              name="svg-output-scale"
              options={SCALE_CHOICES}
              value={scale}
              onChange={(next) => {
                setScale(next);
                setDownloaded(false);
              }}
              hint={t.sizes(
                Math.round(loaded.intrinsic.width),
                Math.round(loaded.intrinsic.height),
                outputSize.width,
                outputSize.height,
              )}
            />
          </div>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <span className="text-sm font-medium">{t.original}</span>
              <div className="flex min-h-32 items-center justify-center rounded-default border border-border bg-checkerboard p-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- local object URL for a user-picked SVG */}
                <img
                  src={loaded.url}
                  alt={t.originalAlt}
                  className="max-h-48 max-w-full object-contain"
                />
              </div>
            </div>

            <div className="flex w-full shrink-0 flex-col gap-2 lg:w-56">
              <span className="text-sm font-medium">{t.preview}</span>
              <p className={HINT_CLASS}>{t.previewHint}</p>
              <div className="flex min-h-32 items-center justify-center rounded-default border border-border bg-checkerboard p-3">
                {previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- live canvas export preview
                  <img
                    src={previewUrl}
                    alt={t.previewAlt}
                    className="max-h-48 max-w-full object-contain"
                  />
                ) : (
                  <span className={HINT_CLASS}>{t.previewUpdating}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" onClick={handleDownload}>
              <DownloadIcon />
              {t.download(format === "webp" ? "WebP" : "PNG")}
            </Button>
            {downloaded ? <Notice tone="success">{t.downloaded}</Notice> : null}
          </div>
        </>
      ) : (
        <DropPrompt message={t.empty}>
          <FilePicker accept={SVG_ACCEPT} inputLabel={t.chooseFileLabel} onFile={handleFile} variant="primary">
            {t.choose}
          </FilePicker>
        </DropPrompt>
      )}

      {/*
        Only the part the footer does not already cover. "Nothing is
        uploaded" is the site-wide promise; that reloading destroys work
        you have not downloaded is specific to this tool.
      */}
      <p className={HINT_CLASS}>{t.reloadWarning}</p>
    </DropZone>
  );
}
