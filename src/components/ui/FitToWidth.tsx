"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface Fit {
  scale: number;
  height: number;
}

/**
 * Shows content at its natural width when there is room, and scaled down
 * to fit when there isn't, the way a print preview shrinks a page. For
 * previews of fixed-width output (an email signature, a page) where
 * reflowing the content would misrepresent it and a horizontal scrollbar
 * would hide part of it.
 *
 * Purely visual: the content keeps its real size for layout inside, so
 * what is measured or exported elsewhere is unaffected.
 */
export function FitToWidth({ children }: { children: ReactNode }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<Fit | null>(null);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner || typeof ResizeObserver === "undefined") return;

    // Watches both boxes: the room available changes with the window, the
    // content's natural size changes as it is edited. offsetWidth/Height
    // ignore the transform, so they are always the natural size.
    const observer = new ResizeObserver(() => {
      const available = outer.clientWidth;
      const natural = inner.offsetWidth;
      // A hidden pane measures 0: keep the last fit until it is shown.
      if (!available || !natural) return;
      const scale = Math.min(1, available / natural);
      const height = inner.offsetHeight * scale;
      setFit((previous) =>
        previous && previous.scale === scale && previous.height === height ? previous : { scale, height },
      );
    });
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  const scaled = fit !== null && fit.scale < 1;

  return (
    <div ref={outerRef} className="w-full overflow-hidden" style={scaled ? { height: fit.height } : undefined}>
      <div
        ref={innerRef}
        className="w-max origin-top-left"
        style={scaled ? { transform: `scale(${fit.scale})` } : undefined}
      >
        {children}
      </div>
    </div>
  );
}
