/**
 * Re-export of the shared print helper (see src/lib/print-document.ts).
 *
 * Kept as its own module so Tool.tsx can be tested without it: jsdom
 * implements neither window.print nor iframe document.write well enough to
 * exercise printing, so the tests mock this seam rather than the DOM.
 */
export { printDocument } from "@/lib/print-document";
