import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("next/dynamic", () => ({
  default: () => () => null,
}));

import { ToolPage, toolMetadata, toolStaticParams } from "../ToolPage";

describe("ToolPage", () => {
  it("calls notFound() for a slug that isn't in the registry", () => {
    expect(() => ToolPage({ locale: "en", slug: "does-not-exist" })).toThrow("NEXT_NOT_FOUND");
  });

  it("calls notFound() for the reserved placeholder slug (empty-catalog fallback)", () => {
    expect(() => ToolPage({ locale: "es", slug: "__placeholder__" })).toThrow("NEXT_NOT_FOUND");
  });
});

describe("toolStaticParams", () => {
  it("returns one entry per registered tool slug", () => {
    expect(toolStaticParams()).toEqual([
      { slug: "image-crop" },
      { slug: "svg-convert" },
      { slug: "email-signature" },
      { slug: "md-to-pdf" },
      { slug: "cv-builder" },
      { slug: "password-generator" },
    ]);
  });
});

describe("toolMetadata", () => {
  it("uses the tool's own title and description in the page's locale", () => {
    expect(toolMetadata("en", "cv-builder")).toMatchObject({ title: "CV Builder" });
    expect(toolMetadata("es", "cv-builder")).toMatchObject({ title: "Creador de CV" });
  });

  it("links every language version of the tool for search engines", () => {
    expect(toolMetadata("es", "md-to-pdf").alternates).toEqual({
      canonical: "/es/tools/md-to-pdf",
      languages: {
        en: "/tools/md-to-pdf",
        es: "/es/tools/md-to-pdf",
        "x-default": "/tools/md-to-pdf",
      },
    });
  });

  it("returns nothing for an unknown slug", () => {
    expect(toolMetadata("en", "does-not-exist")).toEqual({});
  });
});
