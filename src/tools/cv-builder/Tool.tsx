"use client";

import { useSyncExternalStore } from "react";
import { CvBuilder } from "./CvBuilder";

const subscribeNever = () => () => {};

/**
 * CV Builder — personal details plus sections in, ATS-friendly PDF out.
 *
 * The page is prerendered at build time, but the CV draft lives in this
 * browser's localStorage. Rendering the editor only once on the client
 * (useSyncExternalStore reports `false` while hydrating, then `true`) lets
 * it start from the saved draft with no hydration mismatch and no
 * setState-in-an-effect.
 *
 * Deliberately does not import anything from password-generator/recents —
 * see eslint.config.mjs's `no-restricted-imports` boundary.
 */
export default function CvBuilderTool() {
  const isClient = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );

  if (!isClient) {
    return (
      <div className="flex min-h-96 items-center justify-center rounded-default border border-border">
        <p className="text-sm text-foreground/60">Loading the CV builder…</p>
      </div>
    );
  }

  return <CvBuilder />;
}
