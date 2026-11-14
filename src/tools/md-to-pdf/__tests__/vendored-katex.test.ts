import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// /public/katex is a vendored copy of katex/dist (see math-assets.ts). The
// class names in the HTML KaTeX emits must match the stylesheet they are
// styled by, so a version bump that forgets to re-copy it fails here.
const root = process.cwd();
const dist = join(root, "node_modules/katex/dist");
const vendored = join(root, "public/katex");

describe("vendored KaTeX assets", () => {
  it("match the installed katex package", () => {
    expect(readFileSync(join(vendored, "katex.min.css"), "utf8")).toBe(
      readFileSync(join(dist, "katex.min.css"), "utf8"),
    );
  });

  it("include every woff2 font the stylesheet references", () => {
    const css = readFileSync(join(vendored, "katex.min.css"), "utf8");
    const referenced = [...new Set(css.match(/fonts\/[\w-]+\.woff2/g))];
    const present = readdirSync(join(vendored, "fonts"));
    expect(referenced.length).toBeGreaterThan(0);
    for (const file of referenced) {
      expect(present).toContain(file.replace("fonts/", ""));
    }
  });
});
