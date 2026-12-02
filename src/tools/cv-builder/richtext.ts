/**
 * Markdown-lite → HTML for the CV's longer fields (job details, skills,
 * profile, references).
 *
 * Deliberately a much smaller language than Markdown to PDF's parser, and
 * deliberately not that parser: a CV has no headings, tables, code or math
 * (a "$50,000 budget" must stay a price), and that module pulls in KaTeX.
 * What it supports is what a CV needs and what the editor toolbar inserts:
 *
 * - Lines starting with `-`, `*`, `•` (and the other bullet glyphs Word and
 *   PDFs paste in) become bullets.
 * - A line right after a bullet, with no blank line between, continues that
 *   bullet. Text copied out of an old PDF CV arrives hard-wrapped
 *   mid-sentence; this is what makes it paste cleanly.
 * - Other consecutive lines form one paragraph with their line breaks kept
 *   (so "Role\nPhone" stays on two lines). A blank line ends a paragraph.
 * - Inline: **bold**, __bold__, *italic*, _italic_, [label](url) and bare
 *   https:// or www. links.
 *
 * Every byte of input is HTML-escaped before any markup is produced; link
 * targets go through sanitizeUrl. See src/lib/html.ts.
 */

import { escapeHtml, sanitizeUrl, trustedHtml, type SafeHtml } from "@/lib/html";

// U+F0B7 is the private-use bullet Word's Symbol font leaves behind when a
// list is copied as plain text; "–" is a common bullet in Spanish CVs.
const BULLET = /^\s*(?:[-*•·▪◦‣–])\s+(.*)$/;
const BULLET_ONLY = /^\s*(?:[-*•·▪◦‣–])\s*$/;

const SLOT = "\u0000";
const LINK = /\[([^\]\n]+)\]\(([^)\s]+)\)/g;
const AUTOLINK = /(^|[\s(])((?:https?:\/\/|www\.)[^\s<>()]+[^\s<>().,;:!?'"])/g;

function renderEmphasis(escaped: string): string {
  return (
    escaped
      .replace(/\*\*([^*]+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[\s(])__([^_]+?)__(?=[\s).,!?;:]|$)/g, "$1<strong>$2</strong>")
      .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, "$1<em>$2</em>")
      // `_` needs word boundaries so snake_case and URLs-as-text survive.
      .replace(/(^|[\s(])_([^_\s][^_]*?)_(?=[\s).,!?;:]|$)/g, "$1<em>$2</em>")
  );
}

/**
 * Inline markup for one line of raw (unescaped) text. Links are swapped
 * out for placeholders before emphasis runs, so an underscore or asterisk
 * inside a URL can never be read as italics and break the href.
 */
export function renderInline(raw: string): string {
  const slots: string[] = [];
  const stash = (markup: string) => {
    slots.push(markup);
    return `${SLOT}${slots.length - 1}${SLOT}`;
  };

  // Null bytes never mean anything in typed text; stripping them first
  // means input cannot forge one of our placeholders.
  const escaped = escapeHtml(raw.replace(/\0/g, ""));

  const masked = escaped
    .replace(LINK, (_match, label: string, href: string) => {
      const target = sanitizeUrl(withScheme(href));
      return stash(target === null ? renderEmphasis(label) : `<a href="${target}">${renderEmphasis(label)}</a>`);
    })
    .replace(AUTOLINK, (match, lead: string, url: string) => {
      const target = sanitizeUrl(withScheme(url));
      return target === null ? match : `${lead}${stash(`<a href="${target}">${url}</a>`)}`;
    });

  return renderEmphasis(masked).replace(/\0(\d+)\0/g, (_match, index: string) => slots[Number(index)] ?? "");
}

/** `www.example.com` → `https://www.example.com`; anything with a scheme is untouched. */
export function withScheme(url: string): string {
  return /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`;
}

/**
 * Block-level rendering. Returns null for blank input so callers can skip
 * the surrounding markup entirely.
 */
export function renderRichText(source: string): SafeHtml | null {
  const blocks: string[] = [];
  let bullets: string[] = [];
  let paragraph: string[] = [];

  const flushBullets = () => {
    if (bullets.length) blocks.push(`<ul>${bullets.map((item) => `<li>${item}</li>`).join("")}</ul>`);
    bullets = [];
  };
  const flushParagraph = () => {
    if (paragraph.length) blocks.push(`<p>${paragraph.join("<br>")}</p>`);
    paragraph = [];
  };

  // Raw text is collected per bullet and rendered once complete, so inline
  // markup can span a continuation line (a **bold phrase that wraps**).
  let pendingBullet: string | null = null;
  const closeBullet = () => {
    if (pendingBullet !== null) bullets.push(renderInline(pendingBullet));
    pendingBullet = null;
  };

  for (const line of source.replace(/\r\n?/g, "\n").split("\n")) {
    if (!line.trim() || BULLET_ONLY.test(line)) {
      closeBullet();
      flushBullets();
      flushParagraph();
      continue;
    }

    const bullet = BULLET.exec(line);
    if (bullet) {
      closeBullet();
      flushParagraph();
      pendingBullet = bullet[1].trim();
      continue;
    }

    if (pendingBullet !== null) {
      pendingBullet += ` ${line.trim()}`;
      continue;
    }

    paragraph.push(renderInline(line.trim()));
  }

  closeBullet();
  flushBullets();
  flushParagraph();

  return blocks.length ? trustedHtml(blocks.join("")) : null;
}

/**
 * Short multi-line text (a reference's role and phone): every line kept as
 * its own line, inline markup applied, no bullets or paragraphs.
 */
export function renderLines(source: string): SafeHtml | null {
  const lines = source
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map(renderInline);
  return lines.length ? trustedHtml(lines.join("<br>")) : null;
}
