import type { ComponentType } from "react";
import type { Localized } from "@/i18n/locales";

export type ToolCategory = "content" | "image" | "security";

export interface ToolManifest {
  /** Stays the same in every locale: it is the tool's URL segment. */
  slug: string;
  /** Shown in the catalog, the tool's heading and its page title. */
  title: Localized<string>;
  /** One or two sentences, shown under the title and as the page description. */
  description: Localized<string>;
  category: ToolCategory;
  /**
   * Which of the two tool layouts this is. Omitted means "default".
   * - "default": one reading-width column — pick an input, set options,
   *   get a result (image crop, SVG convert, password generator).
   * - "wide": an editor next to a live preview of the result, built with
   *   the shared <Workspace> from src/components/ui/Workspace.tsx (CV
   *   Builder, Markdown to PDF, Email Signature).
   */
  layout?: ToolLayout;
}

export type ToolLayout = "default" | "wide";

export interface ToolEntry {
  manifest: ToolManifest;
  // Loader for the tool's UI. Registry entries must use a literal dynamic
  // import() path — never interpolate a slug into import() — so the module
  // graph stays closed to arbitrary strings and each tool ships its own chunk.
  load: () => Promise<{ default: ComponentType }>;
}

export interface CategoryGroup {
  category: ToolCategory;
  label: Localized<string>;
  tools: ToolEntry[];
}
