/**
 * HTML-string safety helpers shared by every tool that builds markup as a
 * string (Markdown to PDF, CV Builder).
 *
 * Every tool here runs on the SAME ORIGIN that stores the password
 * generator's recents in localStorage, so markup built from user input must
 * never be able to execute. Two rules cover it: text is escaped before it
 * becomes markup (`escapeHtml`, or the `html` tag below, which escapes every
 * interpolation by default), and link targets go through `sanitizeUrl`.
 */

const ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ESCAPE_MAP[character]);
}

/**
 * Returns the URL if it is safe to put in an href/src, or null to drop the
 * link. Escaping alone does not cover this: `[x](javascript:...)` contains
 * no HTML metacharacters, so it survives escapeHtml untouched and would
 * still execute on click.
 *
 * Tested against a copy with whitespace and control characters removed,
 * because browsers read `java\tscript:` and `java\nscript:` as the
 * javascript: scheme. Entity obfuscation (`&#106;avascript:`) cannot reach
 * here — escapeHtml has already turned the leading `&` into `&amp;`.
 */
export function sanitizeUrl(raw: string, allowInlineImage = false): string | null {
  const url = raw.trim();
  if (!url) return null;

  const collapsed = url.replace(/[\s\u0000-\u001F\u007F]/g, "");
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(collapsed);

  if (scheme) {
    const protocol = scheme[1].toLowerCase();

    if (protocol === "data") {
      // Only image payloads, and only where an image is expected. A
      // data:text/html URL is a same-origin script vector.
      return allowInlineImage &&
        /^data:image\/(png|jpe?g|gif|webp|avif|svg\+xml);/i.test(collapsed)
        ? url
        : null;
    }

    const ALLOWED = ["http", "https", "mailto", "tel"];
    if (!ALLOWED.includes(protocol)) return null;
  }

  return url;
}

/**
 * Markup that is already safe to splice into a document. Only the `html`
 * tag and `trustedHtml` create one, so holding a SafeHtml is the proof that
 * its contents were escaped (or deliberately vetted) somewhere upstream.
 */
export class SafeHtml {
  constructor(readonly value: string) {}

  toString(): string {
    return this.value;
  }
}

export type HtmlValue = SafeHtml | string | number | null | undefined | false | readonly HtmlValue[];

function renderValue(value: HtmlValue): string {
  if (value === null || value === undefined || value === false) return "";
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map(renderValue).join("");
  return escapeHtml(String(value));
}

/**
 * Tagged template that escapes every interpolation unless it is already a
 * SafeHtml. Escaping is the default, so forgetting it is not possible:
 *
 *   html`<p class="name">${userInput}</p>`
 *
 * `null`, `undefined` and `false` render as nothing, which keeps optional
 * fragments readable (`${hasPhoto && html`<img …>`}`). Arrays are joined.
 */
export function html(strings: TemplateStringsArray, ...values: HtmlValue[]): SafeHtml {
  let out = strings[0];
  for (let index = 0; index < values.length; index += 1) {
    out += renderValue(values[index]) + strings[index + 1];
  }
  return new SafeHtml(out);
}

/**
 * Marks a string as safe WITHOUT escaping it. Only for markup produced by
 * code in this repo (stylesheets, static SVG icons, a renderer that has
 * already escaped its input) — never for anything a user typed.
 */
export function trustedHtml(markup: string): SafeHtml {
  return new SafeHtml(markup);
}
