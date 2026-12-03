import { describe, expect, it } from "vitest";
import { localePath, splitLocalePath } from "../locales";

describe("localePath", () => {
  it("keeps English on the unprefixed URLs the site already had", () => {
    expect(localePath("en", "/")).toBe("/");
    expect(localePath("en", "/tools/cv-builder")).toBe("/tools/cv-builder");
  });

  it("puts Spanish under /es, without a trailing slash on the home page", () => {
    expect(localePath("es", "/")).toBe("/es");
    expect(localePath("es", "/tools/cv-builder")).toBe("/es/tools/cv-builder");
  });
});

describe("splitLocalePath", () => {
  it("reads the locale and the locale-free path back out of a URL", () => {
    expect(splitLocalePath("/")).toEqual({ locale: "en", path: "/" });
    expect(splitLocalePath("/tools/md-to-pdf")).toEqual({ locale: "en", path: "/tools/md-to-pdf" });
    expect(splitLocalePath("/es")).toEqual({ locale: "es", path: "/" });
    expect(splitLocalePath("/es/tools/md-to-pdf")).toEqual({ locale: "es", path: "/tools/md-to-pdf" });
  });

  it("doesn't mistake a path that merely starts with the letters 'es' for Spanish", () => {
    expect(splitLocalePath("/especial")).toEqual({ locale: "en", path: "/especial" });
  });

  it("round-trips with localePath", () => {
    for (const locale of ["en", "es"] as const) {
      for (const path of ["/", "/tools/image-crop"]) {
        expect(splitLocalePath(localePath(locale, path))).toEqual({ locale, path });
      }
    }
  });
});
