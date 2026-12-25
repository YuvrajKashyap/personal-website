"use client";

import { useEffect, type RefObject } from "react";

/** Turns an element's place on the page into the scroll offsets to run between. */
export type ScrollRange = (
  box: Readonly<{ top: number; bottom: number }>,
  viewport: number,
) => readonly [from: number, to: number];

/**
 * Publishes the stretch of page scroll an element's scroll-timeline animation
 * covers, as `--scroll-from` and `--scroll-to` (see `animation-range` in
 * globals.css). CSS `view()` timelines cannot do this inside `.home-sections`:
 * it clips with `overflow: hidden`, so they would watch it instead of the
 * page. Measured when the page's size changes, never while scrolling.
 */
export function useScrollRange(
  ref: RefObject<HTMLElement | null>,
  range: ScrollRange,
  enabled: boolean,
) {
  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return undefined;

    const measure = () => {
      const rect = element.getBoundingClientRect();
      const [from, to] = range(
        { top: rect.top + window.scrollY, bottom: rect.bottom + window.scrollY },
        document.documentElement.clientHeight,
      );
      element.style.setProperty("--scroll-from", `${from.toFixed(2)}px`);
      element.style.setProperty("--scroll-to", `${to.toFixed(2)}px`);
    };

    // Runs once on observe, then whenever the element or the page resizes.
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    observer.observe(document.body);
    window.addEventListener("resize", measure);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [ref, range, enabled]);
}
