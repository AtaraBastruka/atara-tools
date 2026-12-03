import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const toolDir = dirname(dirname(fileURLToPath(import.meta.url)));

/** Every non-test source file in the tool, including subfolders. */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "__tests__" ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [relative(toolDir, path)] : [];
  });
}

const SOURCE_FILES = sourceFiles(toolDir);
const IMPORT_SPECIFIER = /^\s*(?:import|export)\s+(?:[^;]*?\s+from\s+)?["']([^"']+)["']/gm;

describe("cv-builder's real source files never import recents", () => {
  it("finds the tool's source files", () => {
    expect(SOURCE_FILES).toContain("Tool.tsx");
    expect(SOURCE_FILES).toContain(join("templates", "ats-classic.ts"));
  });

  it.each(SOURCE_FILES)("%s has no import specifier naming recents or password-generator", (fileName) => {
    const contents = readFileSync(join(toolDir, fileName), "utf8");
    for (const [, specifier] of contents.matchAll(IMPORT_SPECIFIER)) {
      expect(specifier).not.toMatch(/recents/i);
      expect(specifier).not.toMatch(/password-generator/i);
    }
  });

  it.each(SOURCE_FILES)("%s does not pull in Markdown to PDF (and with it KaTeX)", (fileName) => {
    const contents = readFileSync(join(toolDir, fileName), "utf8");
    for (const [, specifier] of contents.matchAll(IMPORT_SPECIFIER)) {
      expect(specifier).not.toMatch(/md-to-pdf|katex/i);
    }
  });
});
