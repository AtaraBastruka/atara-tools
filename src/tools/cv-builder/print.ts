/**
 * Re-export of the shared print helper (see src/lib/print-document.ts).
 * Its own module so the tool's tests can mock printing: jsdom implements
 * neither window.print nor iframe document.write.
 */
export { printDocument } from "@/lib/print-document";
