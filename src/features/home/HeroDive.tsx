"use client";

import { useEffect, useRef } from "react";
import { usePhoneVisuals } from "@/lib/motion/phone-visuals";
import { prefersReducedMotion, usePrefersReducedMotion } from "@/lib/motion/use-prefers-reduced-motion";

/** The elements whose styles read `--dive` (see the hero dive in globals.css). */
const DIVE_TARGETS =
  ".home-hero-media, .home-dark-hero-section, .home-light-hero-section";

/**
 * Original phone animation and fallback for browsers without CSS timelines.
 * Supported desktop browsers follow the scroll position in globals.css.
 *
 * Kept cheap because it runs on every scroll frame:
 *  - `--dive` is written straight onto the few elements that use it and is
 *    registered as non-inherited, so the browser restyles those elements
 *    instead of the whole hero subtree.
 *  - The hero's height is measured when its size changes, not per frame, and
 *    the scroll offset comes from the scroll event, so a frame never forces
 *    a layout. Once the hero is fully scrolled away, frames do nothing.
 */
export function HeroDive() {
  const ref = useRef<HTMLSpanElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const phone = usePhoneVisuals();

  useEffect(() => {
    const section = ref.current?.closest("section");
    if (!section) return;
    if (reducedMotion || prefersReducedMotion()) return;
    if (!phone && CSS.supports("view-timeline-name: --hero-exit") &&
        CSS.supports("animation-range: exit-crossing 0% exit-crossing 100%")) return;

    const targets = Array.from(section.querySelectorAll<HTMLElement>(DIVE_TARGETS));
    // The copy lifts and fades as the hero leaves. Without its own layer each
    // of those frames repainted the whole page; with one it is composited.
    // The layer exists only mid-dive, so the hero at rest renders as before.
    const copy = targets.filter((target) => !target.matches(".home-hero-media"));
    let lifted = false;
    let frame = 0;
    let last = -1;
    let height = section.offsetHeight || 1;
    let scrollY = window.scrollY;

    const apply = () => {
      frame = 0;
      const progress = Math.min(1, Math.max(0, scrollY / height));
      // Always land exactly on the ends, so a hero back at rest is fully at rest.
      if (progress === last || (Math.abs(progress - last) < 0.002 && progress > 0 && progress < 1)) return;
      last = progress;
      const value = progress.toFixed(3);
      for (const target of targets) target.style.setProperty("--dive", value);
      const midDive = progress > 0 && progress < 1;
      if (midDive !== lifted) {
        lifted = midDive;
        for (const target of copy) target.style.willChange = midDive ? "translate, opacity" : "";
      }
    };

    const schedule = () => {
      if (frame === 0) frame = window.requestAnimationFrame(apply);
    };

    const onScroll = () => {
      scrollY = window.scrollY;
      schedule();
    };

    // Layout is fresh when a resize observer runs, so reading it here is free.
    const resizeObserver = new ResizeObserver(() => {
      height = section.offsetHeight || 1;
      scrollY = window.scrollY;
      schedule();
    });

    apply();
    resizeObserver.observe(section, { box: "border-box" });
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      if (frame !== 0) window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener("scroll", onScroll);
      for (const target of targets) target.style.removeProperty("--dive");
      for (const target of copy) target.style.willChange = "";
    };
  }, [phone, reducedMotion]);

  return <span ref={ref} hidden />;
}
