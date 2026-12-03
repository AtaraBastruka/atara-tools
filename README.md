# Atara Tools

A small, growing catalog of browser-based utilities — image cropping, SVG
to PNG/WebP conversion, email signature building, Markdown to PDF, an
ATS-friendly CV builder, secret generation, and more to come. Built with Next.js (App Router), TypeScript,
and Tailwind CSS, and deployed as a static site.

## Privacy

Every tool runs **entirely client-side**. No file, image, or generated
value you work with in this app is ever sent over the network:

- No backend, no API routes, no database.
- No accounts, no auth, no cloud storage. This is not a vault.
- No analytics in v1 (see [Analytics](#analytics) below for the seam left
  for later, if it's ever added).
- Anything a tool "remembers" (e.g. a short recents list) lives in your
  browser's `localStorage` only, and is documented per-tool in-app.

## Getting started

```bash
npm install
npm run dev       # http://localhost:3000
npm run build      # static export to ./out
npm run lint
npm run typecheck
npm test           # vitest run
```

This project uses `next.config.ts`'s `output: 'export'`, so `npm run build`
produces a fully static `out/` directory with no Node server required at
runtime (suitable for any static host, deployed here on Vercel).

## Adding a tool

Tools follow one explicit convention — no auto-discovery magic:

1. Create a folder under `src/tools/<slug>/` with:
   - `manifest.ts` — exports a `ToolManifest`: `slug`; `title` and
     `description`, one per language (`{ en: "…", es: "…" }`);
     `category`; and optionally `layout: "wide"` (see step 2).
   - `Tool.tsx` — a default-exported React component. It renders inside a
     shared `ToolShell` (title and description) and owns its content area.
   - `messages.ts` — every string the tool shows, in every language (see
     [Languages](#languages)).
2. Pick one of the two layouts, so a new tool looks and behaves like the
   ones beside it:
   - **Single column** (default): input → options → result → the one
     primary action. Image Crop and SVG Convert are the reference.
   - **Editor + preview** (`layout: "wide"`): render a `<Workspace>` from
     `src/components/ui/Workspace.tsx` with a `toolbar` (document settings
     and actions), an `editor` and a `preview`. It handles the side-by-side
     panes, the sticky preview and the Edit / Preview switch on phones.
     CV Builder, Markdown to PDF and Email Signature use it.

   Build the UI from `src/components/ui/` (`Button`, `Field` and
   `INPUT_CLASS`, `ChoiceGroup`, `Checkbox`, `FilePicker`, `Notice`,
   `Dialog`, `FitToWidth`…) and colour it only with the design tokens in
   `src/app/globals.css` (`text-muted-foreground`, `bg-surface`,
   `border-input`, `text-danger`…). Lint rejects raw palette colours, and
   a test checks every token pair for WCAG AA contrast in both themes. If
   a tool needs something the shared set lacks, add it there, not in the
   tool's folder.
3. Add one entry to `src/lib/tools-registry.ts`'s `TOOLS` array, loading the
   tool via a **literal** dynamic `import()` path (never interpolate a slug
   into `import()` — that keeps the module graph closed to arbitrary
   strings and keeps each tool's JS in its own chunk, unfetched until a
   user opens it).
4. The tool's category appears in the catalog/nav automatically once it has
   at least one tool; categories with zero tools never render.
5. Only if the tool needs a *new* category: add it to `ToolCategory` in
   `src/lib/types.ts`, then to `CATEGORY_LABELS` (one label per language)
   and `CATEGORY_ORDER` in the registry. The label map is a
   `Record<ToolCategory, Localized<string>>`, so TypeScript will point at
   anything you missed.

That's it: **one new folder + one registry line** turns a tool on, in
every language.

## Languages

The site is published in English and Spanish:

| | English | Spanish |
|---|---|---|
| Catalog | `/` | `/es` |
| A tool | `/tools/<slug>` | `/es/tools/<slug>` |

- **The URL decides the language.** English keeps the unprefixed URLs the
  site always had, so links already shared keep working. Each language
  has its own root layout (`src/app/(en)/`, `src/app/(es)/`) that renders
  the shared pages in `src/app/_site/`, so `<html lang>`, the page title,
  the description and the `hreflang` links are right in the static HTML.
  There is no middleware and no redirect (`output: "export"` has neither).
- **Strings live next to the code that shows them.** Each tool has a
  `messages.ts`; the shell's are in `src/components/shell/messages.ts`.
  Write them with `defineMessages` from `src/i18n/locales.ts`:

  ```ts
  export const messages = defineMessages({
    en: { save: "Save PDF", pages: (n: number) => `${n} pages` },
    es: { save: "Guardar PDF", pages: (n: number) => `${n} páginas` },
  });
  ```

  The shape comes from `en`; a missing, extra or mistyped Spanish string
  fails typecheck. Client components read the page's strings with
  `useMessages(messages)`; server components get `locale` as a prop.
- **Spanish style:** neutral Latin American Spanish, "tú", sentence case.
- **A tool's output can have its own language.** The CV Builder's CV
  language is chosen separately from the interface: a Spanish speaker may
  need an English CV.
- **Canonical and `hreflang` URLs** need the site's address. On Vercel it
  comes from the production domain automatically; elsewhere, build with
  `SITE_URL=https://your.domain`.
- **Adding a language:** add it to `LOCALES` in `src/i18n/locales.ts` with
  its URL prefix, add a route group like `src/app/(es)/`, then let
  TypeScript list every bundle that is missing it.

## Analytics

There is no analytics code in this project. If it's ever added, the
intended seam is the root layout (`src/app/layout.tsx`) — an additional
child in `<body>`, gated behind an explicit opt-in/env flag — so it can be
added without touching any tool or shell code.

## Tech stack

- [Next.js](https://nextjs.org/) (App Router) + TypeScript + Tailwind CSS
- Static export (`output: 'export'`), deployed on [Vercel](https://vercel.com/)
- [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/) for unit/component tests
- GitHub Actions CI: lint, typecheck, unit tests, build — on every PR

## License

[MIT](./LICENSE)
