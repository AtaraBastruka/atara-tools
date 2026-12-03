import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * The colour tokens in globals.css are the only colours tools may use (see
 * eslint.config.mjs), so checking them here checks every screen at once.
 */
const css = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "../../../app/globals.css"),
  "utf8",
).replace(/\/\*[\s\S]*?\*\//g, "");

function block(selector: RegExp): Record<string, string> {
  const match = css.match(selector);
  if (!match) throw new Error(`globals.css has no block matching ${selector}`);
  return Object.fromEntries(
    [...match[1].matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]),
  );
}

const light = block(/:root,\s*:root\[data-theme="light"\]\s*\{([^}]*)\}/);
const darkFromOs = block(/:root:not\(\[data-theme="light"\]\)\s*\{([^}]*)\}/);
const darkFromToggle = block(/:root\[data-theme="dark"\]\s*\{([^}]*)\}/);

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

// [foreground token, background token, WCAG AA minimum]
const PAIRS: ReadonlyArray<[string, string, number]> = [
  // Text: 4.5:1.
  ["foreground", "background", 4.5],
  ["foreground", "surface", 4.5],
  ["muted-foreground", "background", 4.5],
  ["muted-foreground", "surface", 4.5],
  ["accent-foreground", "accent", 4.5],
  ["accent-foreground", "accent-hover", 4.5],
  ["accent", "background", 4.5],
  ["danger", "background", 4.5],
  ["danger", "surface", 4.5],
  ["warning", "background", 4.5],
  ["warning", "surface", 4.5],
  ["success", "background", 4.5],
  ["success", "surface", 4.5],
  // Edges that identify a control, and the focus ring: 3:1.
  ["input", "background", 3],
  ["input", "surface", 3],
  ["ring", "background", 3],
];

describe("design tokens", () => {
  it("defines every token in both themes", () => {
    expect(Object.keys(darkFromToggle).sort()).toEqual(
      Object.keys(light).filter((name) => name !== "radius").sort(),
    );
  });

  it("keeps the OS-preference and manual-toggle dark themes identical", () => {
    expect(darkFromOs).toEqual(darkFromToggle);
  });

  for (const [theme, tokens] of [
    ["light", light],
    ["dark", darkFromToggle],
  ] as const) {
    describe(`${theme} theme`, () => {
      it.each(PAIRS)("%s on %s meets %s:1", (fg, bg, minimum) => {
        expect(tokens[fg], `--${fg}`).toMatch(/^#[0-9a-f]{6}$/i);
        expect(tokens[bg], `--${bg}`).toMatch(/^#[0-9a-f]{6}$/i);
        expect(contrast(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(minimum);
      });
    });
  }
});
