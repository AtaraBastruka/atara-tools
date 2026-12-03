/**
 * Folds text for matching: lower case, accents removed, so "imágen",
 * "Imagen" and "imagen" are the same word to a search.
 */
export function normalizeForSearch(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Every word of the query appears somewhere in the (already normalized) text. */
export function matchesQuery(normalizedText: string, query: string): boolean {
  return normalizeForSearch(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => normalizedText.includes(word));
}
