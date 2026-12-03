"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * The element's content width, kept current with a ResizeObserver. It is 0
 * until first measured, while the element is hidden (display: none), and
 * wherever ResizeObserver doesn't exist (the jsdom tests) — callers treat 0
 * as "unknown" and fall back to natural size.
 */
export function useElementWidth(ref: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return width;
}
