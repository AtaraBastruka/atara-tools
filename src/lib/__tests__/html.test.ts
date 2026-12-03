import { describe, expect, it } from "vitest";
import { escapeHtml, html, sanitizeUrl, trustedHtml } from "../html";

describe("html tag", () => {
  it("escapes interpolated strings and numbers", () => {
    expect(html`<p title="${'"x"'}">${"<b>&</b>"} ${3}</p>`.value).toBe(
      '<p title="&quot;x&quot;">&lt;b&gt;&amp;&lt;/b&gt; 3</p>',
    );
  });

  it("splices nested fragments and arrays without double-escaping", () => {
    const items = ["a&b", "c"].map((item) => html`<li>${item}</li>`);
    expect(html`<ul>${items}</ul>`.value).toBe("<ul><li>a&amp;b</li><li>c</li></ul>");
  });

  it("renders null, undefined and false as nothing", () => {
    expect(html`[${null}${undefined}${false}]`.value).toBe("[]");
  });

  it("passes trusted markup through untouched", () => {
    expect(html`${trustedHtml("<svg></svg>")}`.value).toBe("<svg></svg>");
  });
});

describe("shared helpers", () => {
  it("escapeHtml covers every attribute-breaking character", () => {
    expect(escapeHtml(`<>&"'`)).toBe("&lt;&gt;&amp;&quot;&#39;");
  });

  it("sanitizeUrl refuses script schemes, including obfuscated ones", () => {
    expect(sanitizeUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeUrl("java\tscript:alert(1)")).toBeNull();
    expect(sanitizeUrl("data:text/html,<script>")).toBeNull();
    expect(sanitizeUrl("https://example.com")).toBe("https://example.com");
    expect(sanitizeUrl("mailto:a@example.com")).toBe("mailto:a@example.com");
  });
});
