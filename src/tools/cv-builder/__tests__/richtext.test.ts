import { describe, expect, it } from "vitest";
import { renderInline, renderLines, renderRichText } from "../richtext";

const rich = (source: string) => renderRichText(source)?.value ?? null;

describe("renderRichText", () => {
  it("returns null for blank input", () => {
    expect(rich("")).toBeNull();
    expect(rich("  \n \n")).toBeNull();
  });

  it("turns dash, asterisk and pasted bullet glyphs into one list", () => {
    expect(rich("- One\n* Two\n• Three\n\tFour")).toBe(
      "<ul><li>One</li><li>Two</li><li>Three</li><li>Four</li></ul>",
    );
  });

  it("joins a hard-wrapped line onto the bullet above it (text pasted from a PDF)", () => {
    expect(rich("• Realización de conteos físicos, con\nrespaldo en OneDrive.\n• Siguiente")).toBe(
      "<ul><li>Realización de conteos físicos, con respaldo en OneDrive.</li><li>Siguiente</li></ul>",
    );
  });

  it("lets bold span a wrapped line inside a bullet", () => {
    expect(rich("- a **bold\nphrase** here")).toBe("<ul><li>a <strong>bold phrase</strong> here</li></ul>");
  });

  it("keeps line breaks inside a paragraph and splits paragraphs on blank lines", () => {
    expect(rich("Role\nPhone\n\nNext")).toBe("<p>Role<br>Phone</p><p>Next</p>");
  });

  it("ends a list at a blank line so a paragraph can follow", () => {
    expect(rich("- a\n\nAfter")).toBe("<ul><li>a</li></ul><p>After</p>");
  });

  it("escapes HTML instead of rendering it", () => {
    const output = rich('- <img src=x onerror="alert(1)">');
    expect(output).not.toContain("<img");
    expect(output).toContain("&lt;img");
  });

  it("leaves prices alone — no math, no italics", () => {
    expect(rich("Managed a $50,000 budget and $20,000 in stock")).toBe(
      "<p>Managed a $50,000 budget and $20,000 in stock</p>",
    );
  });
});

describe("renderInline", () => {
  it("renders bold and italic", () => {
    expect(renderInline("**4 stores** and *on time*")).toBe("<strong>4 stores</strong> and <em>on time</em>");
  });

  it("drops javascript: links but keeps their text", () => {
    expect(renderInline("[click](javascript:alert)")).toBe("click");
    expect(renderInline("[click](JavaScript:alert)")).toBe("click");
  });

  it("adds https:// to scheme-less links", () => {
    expect(renderInline("[site](example.com)")).toBe('<a href="https://example.com">site</a>');
  });

  it("autolinks bare URLs without italicising their underscores", () => {
    expect(renderInline("see www.example.com/a_b_c now")).toBe(
      'see <a href="https://www.example.com/a_b_c">www.example.com/a_b_c</a> now',
    );
  });

  it("leaves snake_case and lone asterisks alone", () => {
    expect(renderInline("snake_case_name and 5 * 3 * 2")).toBe("snake_case_name and 5 * 3 * 2");
  });
});

describe("renderLines", () => {
  it("keeps each line, trimmed, with inline markup", () => {
    expect(renderLines(" Data Team Lead \n\n**Tel.** 555 0142")?.value).toBe(
      "Data Team Lead<br><strong>Tel.</strong> 555 0142",
    );
  });
});
