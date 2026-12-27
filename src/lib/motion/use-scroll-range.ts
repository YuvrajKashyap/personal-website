"use client";

import { useMotionValue } from "motion/react";
import { useEffect, type RefObject } from "react";

/** Turns an element's place on the page into the scroll offsets to run between. */
export type ScrollRange = (
  box: Readonly<{ top: number; bottom: number }>,
  viewport: number,
) => readonly [from: number, to: number];

// Match Motion's vertical target offsets. A bounding rect would include
// in-flight entrance transforms and the portrait's own parallax.
function layoutBox(element: HTMLElement) {
  let top = 0;
  let current: Element | null = element;
  while (current instanceof HTMLElement && current !== document.documentElement) {
    top += current.offsetTop;
    current = current.offsetParent;
  }
  return { top, bottom: top + element.clientHeight };
}

function renderedBox(element: HTMLElement) {
  const { top, bottom } = element.getBoundingClientRect();
  return { top: top + window.scrollY, bottom: bottom + window.scrollY };
}

function observeRange(
  element: HTMLElement,
  range: ScrollRange,
  box: typeof layoutBox,
  receive: (from: number, to: number) => void,
) {
  const measure = () => {
    receive(...range(box(element), document.documentElement.clientHeight));
  };
  // Includes the first measurement, font swaps, filtering and disclosures.
  const observer = new ResizeObserver(measure);
  observer.observe(element);
  observer.observe(document.body);
  window.addEventListener("resize", measure);

  return () => {
    observer.disconnect();
    window.removeEventListener("resize", measure);
  };
}

/** For script-driven effects. Only the page offset changes during a
 * scroll. Avoid walking every target's offset parents on every frame. */
export function useRangeProgress(
  ref: RefObject<HTMLElement | null>,
  range: ScrollRange,
  enabled = true,
) {
  const progress = useMotionValue(0);
  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return;

    let start = 0;
    let span: number | undefined;
    const update = () => {
      if (span === undefined) return;
      // Motion treats a page with nothing left to scroll as complete.
      const value = span > 0 ? Math.min(1, Math.max(0, (window.scrollY - start) / span)) : 1;
      if (value !== progress.get()) progress.set(value);
    };
    const stop = observeRange(element, range, layoutBox, (from, to) => {
      start = from;
      span = to - from;
      update();
    });
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      stop();
      window.removeEventListener("scroll", update);
    };
  }, [ref, range, enabled, progress]);
  return progress;
}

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
  box: "rendered" | "layout" = "rendered",
  output: RefObject<HTMLElement | null> = ref,
) {
  useEffect(() => {
    const element = ref.current;
    const target = output.current;
    if (!element || !target || !enabled) return undefined;

    const read = box === "layout" ? layoutBox : renderedBox;
    return observeRange(element, range, read, (from, to) => {
      target.style.setProperty("--scroll-from", `${from.toFixed(2)}px`);
      target.style.setProperty("--scroll-to", `${to.toFixed(2)}px`);
    });
  }, [ref, range, enabled, box, output]);
}
