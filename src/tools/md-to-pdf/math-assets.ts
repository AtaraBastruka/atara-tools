/**
 * Loads KaTeX's stylesheet with its fonts inlined as data: URIs.
 *
 * The files live in /public/katex (a vendored copy of katex/dist; a test
 * fails if it drifts from the installed package). They are fetched once and
 * inlined rather than linked because the preview iframe is sandboxed with no
 * same-origin access: its origin is opaque, so a font fetched from the site
 * would be a blocked cross-origin request. A data: font has no origin to
 * check. The print iframe gets the same string, so preview and PDF match.
 *
 * Only woff2 is kept. Every browser that can print to PDF reads it, and the
 * woff/ttf fallbacks would triple the payload for nothing.
 */

const BASE = "/katex/";

async function toDataUri(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url}`);
  const bytes = new Uint8Array(await response.arrayBuffer());

  let binary = "";
  // Chunked: spreading the whole array into fromCharCode overflows the stack.
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return `data:font/woff2;base64,${btoa(binary)}`;
}

async function build(): Promise<string> {
  const response = await fetch(`${BASE}katex.min.css`);
  if (!response.ok) throw new Error("Could not load the math stylesheet");
  const css = (await response.text()).replace(
    /,url\(fonts\/[\w-]+\.(?:woff|ttf)\) format\("(?:woff|truetype)"\)/g,
    "",
  );

  const files = [...new Set(css.match(/fonts\/[\w-]+\.woff2/g) ?? [])];
  const uris = await Promise.all(files.map((file) => toDataUri(`${BASE}${file}`)));

  let inlined = css;
  files.forEach((file, index) => {
    inlined = inlined.split(`url(${file})`).join(`url(${uris[index]})`);
  });
  return inlined;
}

let cached: Promise<string> | null = null;

export function loadMathStyles(): Promise<string> {
  cached ??= build().catch((error: unknown) => {
    cached = null; // a failed load can be retried
    throw error;
  });
  return cached;
}
