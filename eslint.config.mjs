import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Design-token boundary. Colours come from the roles in src/app/globals.css
// (text-muted-foreground, text-danger, bg-surface, border-input,
// bg-accent…) or from a component in src/components/ui/, never from
// Tailwind's raw palette or from opacity shades of the text colour: those
// are what let each tool drift into its own look, and they are where the
// contrast failures were. `bg-foreground/N` state layers stay allowed.
// (\x2F is "/": esquery's regex syntax can't escape a literal slash.)
const RAW_PALETTE =
  "\\b(?:text|bg|border(?:-[trblxy])?|ring|outline|fill|stroke|divide|from|via|to|shadow|accent|caret|decoration|placeholder)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)\\b";
const FOREGROUND_SHADE = "\\b(?:text|border)-foreground\\x2F";
const TOKEN_MESSAGE =
  "Use a design token (text-muted-foreground, text-danger, bg-surface, border-input…) or a component from src/components/ui/ — not a raw palette colour or a foreground opacity shade. See src/app/globals.css.";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    files: ["src/**/*.tsx"],
    ignores: ["src/**/__tests__/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: `Literal[value=/${RAW_PALETTE}/]`, message: TOKEN_MESSAGE },
        { selector: `TemplateElement[value.raw=/${RAW_PALETTE}/]`, message: TOKEN_MESSAGE },
        { selector: `Literal[value=/${FOREGROUND_SHADE}/]`, message: TOKEN_MESSAGE },
        { selector: `TemplateElement[value.raw=/${FOREGROUND_SHADE}/]`, message: TOKEN_MESSAGE },
      ],
    },
  },
  // Boundary (spec: recents domain — "No other tool, including image crop,
  // MUST write to recents"): every tool except password-generator must
  // never import the generator-scoped recents module.
  {
    files: ["src/tools/**/*.{ts,tsx}"],
    ignores: ["src/tools/password-generator/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/recents", "**/password-generator/*"],
              message:
                "Only password-generator may import recents — other tools have zero history (see spec: recents domain).",
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
