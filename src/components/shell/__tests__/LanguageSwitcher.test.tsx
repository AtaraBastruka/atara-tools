import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import type { Locale } from "@/i18n/locales";

const pathname = vi.hoisted(() => ({ current: "/" as string | null }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));

import { LanguageSwitcher } from "../LanguageSwitcher";

function renderIn(locale: Locale, path: string | null) {
  pathname.current = path;
  return render(
    <LocaleProvider locale={locale}>
      <LanguageSwitcher />
    </LocaleProvider>,
  );
}

describe("LanguageSwitcher", () => {
  beforeEach(() => {
    pathname.current = "/";
  });

  it("links to the same tool in the other language", () => {
    renderIn("en", "/tools/cv-builder");

    expect(screen.getByRole("link", { name: "Español" })).toHaveAttribute(
      "href",
      "/es/tools/cv-builder",
    );
    expect(screen.getByRole("link", { name: "English" })).toHaveAttribute(
      "href",
      "/tools/cv-builder",
    );
  });

  it("links from a Spanish page back to the unprefixed English one", () => {
    renderIn("es", "/es/tools/cv-builder");

    expect(screen.getByRole("link", { name: "English" })).toHaveAttribute(
      "href",
      "/tools/cv-builder",
    );
  });

  it("marks the current language and names the group in that language", () => {
    renderIn("es", "/es");

    expect(screen.getByRole("list", { name: "Idioma" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Español" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: "English" })).not.toHaveAttribute("aria-current");
  });

  it("labels each link in its own language, for screen readers and hreflang", () => {
    renderIn("en", "/");

    const spanish = screen.getByRole("link", { name: "Español" });
    expect(spanish).toHaveAttribute("lang", "es");
    expect(spanish).toHaveAttribute("hreflang", "es");
    expect(spanish).toHaveTextContent("ES");
  });

  it("falls back to the home pages when the path is unknown", () => {
    renderIn("en", null);

    expect(screen.getByRole("link", { name: "Español" })).toHaveAttribute("href", "/es");
    expect(screen.getByRole("link", { name: "English" })).toHaveAttribute("href", "/");
  });
});
