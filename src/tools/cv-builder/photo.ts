/**
 * Turns a chosen image file into the CV photo: a square JPEG data URL,
 * small enough to autosave in localStorage (~30–60 KB). Everything happens
 * on a local canvas; the file is never uploaded anywhere.
 */

/** Output edge in pixels — about 2× the printed size (~1in at 300dpi is overkill). */
export const PHOTO_SIZE = 480;
const MAX_INPUT_BYTES = 20 * 1024 * 1024;
const ACCEPTED = /^image\/(?:jpeg|png|webp|gif|avif|bmp)$/;

export const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp,image/gif,image/avif,image/bmp";

export type PhotoErrorCode = "type" | "size" | "unreadable" | "process";

/** A photo the tool can't use. The editor words the message per locale from `code`. */
export class PhotoError extends Error {
  constructor(readonly code: PhotoErrorCode) {
    super(`Photo rejected: ${code}`);
    this.name = "PhotoError";
  }
}

/**
 * Where a square crop of a w×h image starts. Portrait photos are biased
 * toward the top third — a centred square tends to cut off the head in a
 * typical head-and-shoulders shot.
 */
export function squareCrop(width: number, height: number) {
  const side = Math.min(width, height);
  return {
    side,
    x: (width - side) / 2,
    y: height > width ? (height - side) * 0.2 : (height - side) / 2,
  };
}

export async function readPhoto(file: File): Promise<string> {
  if (!ACCEPTED.test(file.type)) {
    throw new PhotoError("type");
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new PhotoError("size");
  }

  let bitmap: ImageBitmap;
  try {
    // Honours EXIF orientation, so phone photos come out upright.
    bitmap = await createImageBitmap(file);
  } catch {
    throw new PhotoError("unreadable");
  }

  try {
    const { side, x, y } = squareCrop(bitmap.width, bitmap.height);
    const size = Math.min(PHOTO_SIZE, side);
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) throw new PhotoError("process");

    // JPEG has no alpha: paint white first so transparent PNGs don't go black.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, size, size);
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, x, y, side, side, 0, 0, size, size);
    return canvas.toDataURL("image/jpeg", 0.86);
  } finally {
    bitmap.close();
  }
}
