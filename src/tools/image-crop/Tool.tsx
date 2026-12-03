"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { Button } from "@/components/ui/Button";
import { DropPrompt, DropZone } from "@/components/ui/DropZone";
import { ChoiceGroup } from "@/components/ui/ChoiceGroup";
import { HINT_CLASS } from "@/components/ui/Field";
import { FilePicker } from "@/components/ui/FilePicker";
import { DownloadIcon } from "@/components/ui/icons";
import { Notice } from "@/components/ui/Notice";
import { useMessages } from "@/i18n/LocaleProvider";
import {
  applyCropDrag,
  buildDownloadFileName,
  constrainBoxToAspect,
  cropBoxToRegion,
  cropRegionToBlob,
  DEFAULT_CROP_BOX,
  loadImageFromFile,
  resolveCropMimeType,
  triggerDownload,
  type CropBox,
  type CropHandle,
} from "./crop";
import {
  CROP_ASPECT_PRESETS,
  CROP_SHAPE_PRESETS,
  isAspectPresetDisabled,
  resolveAspectRatio,
  roundedRectCornerRadius,
  shapeRequiresPngOutput,
  type CropAspectPresetId,
  type CropShapePresetId,
} from "./presets";
import { imageCropMessages } from "./messages";

interface LoadedImage {
  url: string;
  element: HTMLImageElement;
  naturalWidth: number;
  naturalHeight: number;
  fileName: string;
  mimeType: string;
}

// Arrow keys move the frame or a handle by 1% of the image (10% with Shift).
const KEY_DELTAS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

// The visible dot is 16px; the ::after extends the area that catches a
// pointer to 40px, and to 44px on touch screens.
const HANDLE_CLASS =
  "absolute h-4 w-4 rounded-full border-2 border-accent bg-background shadow-sm after:absolute after:-inset-3 after:content-[''] pointer-coarse:after:-inset-3.5";

// Each handle's accessible name is in messages.ts (resizeHandles), keyed by id.
const CORNER_HANDLES: { id: Exclude<CropHandle, "move">; className: string }[] = [
  { id: "nw", className: "-left-2 -top-2 cursor-nwse-resize" },
  { id: "ne", className: "-right-2 -top-2 cursor-nesw-resize" },
  { id: "sw", className: "-left-2 -bottom-2 cursor-nesw-resize" },
  { id: "se", className: "-right-2 -bottom-2 cursor-nwse-resize" },
];

const EDGE_HANDLES: { id: Exclude<CropHandle, "move">; className: string }[] = [
  { id: "n", className: "left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize" },
  { id: "s", className: "bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 cursor-ns-resize" },
  { id: "e", className: "right-0 top-1/2 -translate-y-1/2 translate-x-1/2 cursor-ew-resize" },
  { id: "w", className: "left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize" },
];

function CropDimOverlay({
  crop,
  shape,
  maskId,
}: {
  crop: CropBox;
  shape: CropShapePresetId;
  maskId: string;
}) {
  const x1 = crop.x1 * 100;
  const y1 = crop.y1 * 100;
  const width = (crop.x2 - crop.x1) * 100;
  const height = (crop.y2 - crop.y1) * 100;
  const cx = x1 + width / 2;
  const cy = y1 + height / 2;

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden
    >
      <defs>
        <mask id={maskId}>
          <rect width="100" height="100" fill="white" />
          {shape === "circle" ? (
            <ellipse cx={cx} cy={cy} rx={width / 2} ry={height / 2} fill="black" />
          ) : shape === "rounded-rectangle" ? (
            <rect
              x={x1}
              y={y1}
              width={width}
              height={height}
              rx={roundedRectCornerRadius(width, height)}
              ry={roundedRectCornerRadius(width, height)}
              fill="black"
            />
          ) : (
            <rect x={x1} y={y1} width={width} height={height} fill="black" />
          )}
        </mask>
      </defs>
      <rect width="100" height="100" fill="rgba(0,0,0,0.55)" mask={`url(#${maskId})`} />
    </svg>
  );
}

interface DragState {
  handle: CropHandle;
  startX: number;
  startY: number;
  startBox: CropBox;
}

/**
 * Client-side image crop — free (arbitrary-rectangle) crop plus aspect
 * (free/1:1/4:3/16:9/9:16) and shape (rectangle/circle) presets (spec:
 * image-crop domain; locked decision #4 in tasks). Selecting a file never
 * leaves this component: there is no upload, no localStorage, and no
 * in-memory history beyond the currently-loaded image and the currently
 * selected presets (spec: image-crop domain, "No History or Recents").
 * Deliberately does not import anything from password-generator/recents —
 * see eslint.config.mjs's `no-restricted-imports` boundary for that tool.
 */
export default function ImageCropTool() {
  const [loaded, setLoaded] = useState<LoadedImage | null>(null);
  const [crop, setCrop] = useState<CropBox>(DEFAULT_CROP_BOX);
  const [aspect, setAspect] = useState<CropAspectPresetId>("free");
  const [shape, setShape] = useState<CropShapePresetId>("rectangle");
  // A message key rather than text, so an error already on screen follows the locale.
  const [error, setError] = useState<"readError" | "cropError" | null>(null);
  const [downloaded, setDownloaded] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const previewGenRef = useRef(0);
  const overlayMaskId = useId();
  const keyboardHintId = useId();
  const t = useMessages(imageCropMessages);

  // Recomputed every render from the two preset selections rather than
  // stored itself — keeps "circle forces 1:1" a pure function of state
  // instead of a second place that can drift out of sync with it.
  const aspectRatio = resolveAspectRatio(shape, aspect);

  // Revokes the *previous* object URL as soon as `loaded` is replaced (a
  // new file chosen) and the *current* one on unmount — the only two ways
  // an image stops being displayed. Nothing else in this file ever calls
  // revokeObjectURL, so there is exactly one owner of that lifecycle.
  useEffect(() => {
    const url = loaded?.url;
    if (!url) return;
    return () => URL.revokeObjectURL(url);
  }, [loaded?.url]);

  // Live preview of the exact download output — updates as the crop box,
  // aspect preset, or shape changes so the user sees the final result.
  useEffect(() => {
    if (!loaded) return;

    let cancelled = false;
    const generation = ++previewGenRef.current;
    const region = cropBoxToRegion(crop, loaded.naturalWidth, loaded.naturalHeight);
    const outputMimeType = shapeRequiresPngOutput(shape) ? "image/png" : loaded.mimeType;

    cropRegionToBlob(loaded.element, region, outputMimeType, shape)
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
  }, [loaded, crop, shape]);

  async function handleFile(file: File) {
    setError(null);
    try {
      const { image, url } = await loadImageFromFile(file);
      setLoaded({
        url,
        element: image,
        naturalWidth: image.naturalWidth,
        naturalHeight: image.naturalHeight,
        fileName: file.name,
        mimeType: resolveCropMimeType(file.type),
      });
      // A preset chosen before this image was selected still applies to it.
      setCrop(constrainBoxToAspect(DEFAULT_CROP_BOX, aspectRatio));
      setDownloaded(false);
    } catch {
      setError("readError");
    }
  }

  // A single flat handler (reading which handle was grabbed from a data
  // attribute) rather than a curried `handlePointerDown(handle) => (event)
  // => ...` factory — the curried form calls into the component body to
  // produce each handler during render, which trips the
  // `react-hooks/refs` lint rule's "ref access during render" check even
  // though the actual ref write only ever runs later, from the returned
  // event handler.
  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    const handle = event.currentTarget.dataset.handle as CropHandle | undefined;
    if (!handle) return;
    event.preventDefault();
    // A corner handle sits (visually and in the DOM) inside the move
    // region, and both share this same handler — without stopping
    // propagation here, a pointerdown on a corner handle bubbles up to the
    // move region's own onPointerDown right after, which would overwrite
    // dragRef.current's handle back to "move" and silently turn every
    // resize drag into a move. Discovered while adding PR6's aspect-lock
    // resize tests, which are the first tests to drive a corner handle
    // through the rendered UI rather than calling applyCropDrag directly;
    // this bug predates PR6 and affected free-crop corner resizing too.
    event.stopPropagation();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragRef.current = { handle, startX: event.clientX, startY: event.clientY, startBox: crop };
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const image = imageRef.current;
    if (!drag || !image) return;

    const rect = image.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dx = (event.clientX - drag.startX) / rect.width;
    const dy = (event.clientY - drag.startY) / rect.height;
    setCrop(applyCropDrag(drag.startBox, drag.handle, dx, dy, aspectRatio));
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const handle = event.currentTarget.dataset.handle as CropHandle | undefined;
    const direction = KEY_DELTAS[event.key];
    if (!handle || !direction) return;
    event.preventDefault();
    // Handles sit inside the move region; without this the region would
    // also move the whole frame on the same key press.
    event.stopPropagation();
    const step = event.shiftKey ? 0.1 : 0.01;
    setCrop((previous) =>
      applyCropDrag(previous, handle, direction[0] * step, direction[1] * step, aspectRatio),
    );
  }

  function handleAspectChange(id: CropAspectPresetId) {
    if (isAspectPresetDisabled(shape, id)) return;
    setAspect(id);
    setCrop((previous) => constrainBoxToAspect(previous, resolveAspectRatio(shape, id)));
  }

  function handleShapeChange(id: CropShapePresetId) {
    setShape(id);
    // Locked decision: circle forces 1:1 and disables every other aspect choice.
    const nextAspect = id === "circle" ? "1:1" : aspect;
    setAspect(nextAspect);
    setCrop((previous) => constrainBoxToAspect(previous, resolveAspectRatio(id, nextAspect)));
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    dragRef.current = null;
  }

  async function handleDownload() {
    if (!loaded) return;
    try {
      const region = cropBoxToRegion(crop, loaded.naturalWidth, loaded.naturalHeight);
      // Circle always exports PNG (needs alpha for the transparent corners);
      // rectangle keeps whatever format the source file resolved to (PR5,
      // unchanged) — task 6.6.
      const outputMimeType = shapeRequiresPngOutput(shape) ? "image/png" : loaded.mimeType;
      const blob = await cropRegionToBlob(loaded.element, region, outputMimeType, shape);
      const filename = buildDownloadFileName(loaded.fileName, outputMimeType);
      triggerDownload(blob, filename);
      setDownloaded(true);
    } catch {
      setError("cropError");
    }
  }

  return (
    <DropZone
      accept="image/*"
      onFile={handleFile}
      onReject={() => setError("readError")}
      className="flex flex-col gap-6"
    >
      {loaded ? (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium">{t.image}</span>
          <div className="flex flex-wrap items-center gap-3">
            <FilePicker accept="image/*" inputLabel={t.chooseFileLabel} onFile={handleFile}>
              {t.chooseAnother}
            </FilePicker>
            <span className="min-w-0 truncate text-sm text-muted-foreground">{loaded.fileName}</span>
          </div>
        </div>
      ) : null}

      {error ? <Notice tone="error">{t[error]}</Notice> : null}

      {loaded ? (
        <>
          <div className="flex flex-wrap gap-x-8 gap-y-5">
            <ChoiceGroup
              legend={t.aspectRatio}
              name="crop-aspect"
              options={CROP_ASPECT_PRESETS.map((preset) => ({
                value: preset.id,
                label: t.aspects[preset.id],
                disabled: isAspectPresetDisabled(shape, preset.id),
              }))}
              value={aspect}
              onChange={handleAspectChange}
            />
            <ChoiceGroup
              legend={t.shape}
              name="crop-shape"
              options={CROP_SHAPE_PRESETS.map((preset) => ({
                value: preset.id,
                label: t.shapes[preset.id],
              }))}
              value={shape}
              onChange={handleShapeChange}
            />
          </div>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
            <div className="flex min-w-0 flex-col gap-2">
              <div
                className="relative inline-block max-w-full touch-none select-none"
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- local object URL for a user-picked file, never a remote/optimizable src */}
                <img
                  ref={imageRef}
                  src={loaded.url}
                  alt={t.imageAlt}
                  className="block max-h-[60vh] max-w-full"
                />
                <CropDimOverlay crop={crop} shape={shape} maskId={overlayMaskId} />
                <div
                  role="group"
                  aria-label={t.cropRegion}
                  aria-describedby={keyboardHintId}
                  tabIndex={0}
                  data-handle="move"
                  onPointerDown={handlePointerDown}
                  onKeyDown={handleKeyDown}
                  className={`absolute cursor-move border-2 border-accent bg-transparent shadow-[0_0_0_1px_rgba(255,255,255,0.35)_inset] ${
                    shape === "circle"
                      ? "rounded-full"
                      : shape === "rounded-rectangle"
                        ? "rounded-[12%]"
                        : ""
                  }`}
                  style={{
                    left: `${crop.x1 * 100}%`,
                    top: `${crop.y1 * 100}%`,
                    width: `${(crop.x2 - crop.x1) * 100}%`,
                    height: `${(crop.y2 - crop.y1) * 100}%`,
                  }}
                >
                  {CORNER_HANDLES.map((handle) => (
                    <div
                      key={handle.id}
                      role="button"
                      tabIndex={0}
                      aria-label={t.resizeHandles[handle.id]}
                      aria-describedby={keyboardHintId}
                      data-handle={handle.id}
                      onPointerDown={handlePointerDown}
                      onKeyDown={handleKeyDown}
                      className={`${HANDLE_CLASS} ${handle.className}`}
                    />
                  ))}
                  {!aspectRatio
                    ? EDGE_HANDLES.map((handle) => (
                        <div
                          key={handle.id}
                          role="button"
                          tabIndex={0}
                          aria-label={t.resizeHandles[handle.id]}
                          aria-describedby={keyboardHintId}
                          data-handle={handle.id}
                          onPointerDown={handlePointerDown}
                          onKeyDown={handleKeyDown}
                          className={`${HANDLE_CLASS} ${handle.className}`}
                        />
                      ))
                    : null}
                </div>
              </div>
              <p id={keyboardHintId} className={HINT_CLASS}>
                {t.cropKeyboardHint}
              </p>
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
              {t.download}
            </Button>
            {downloaded ? <Notice tone="success">{t.downloaded}</Notice> : null}
          </div>
        </>
      ) : (
        <DropPrompt message={t.empty}>
          <FilePicker accept="image/*" inputLabel={t.chooseFileLabel} onFile={handleFile} variant="primary">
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
