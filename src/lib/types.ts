import type { ComponentType } from "react";

export type ToolCategory = "content" | "image" | "security";

export interface ToolManifest {
  slug: string;
  title: string;
  description: string;
  category: ToolCategory;
  /**
   * Content width inside ToolShell. "default" is a reading-width column;
   * "wide" is for tools that need side-by-side panes (e.g. an editor next
   * to a live page preview). Omitted means "default".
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
  label: string;
  tools: ToolEntry[];
}
