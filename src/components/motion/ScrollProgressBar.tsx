"use client";

import { motion, useScroll } from "motion/react";

import { usePrefersReducedMotion } from "@/lib/motion/use-prefers-reduced-motion";
import { useScrollTimelineSupport } from "@/lib/motion/use-scroll-timeline-support";

/** Browsers without scroll timelines: the same bar, moved by script. */
function ScriptedProgressBar() {
  const { scrollYProgress } = useScroll();
  return (
    <motion.div
      className="scroll-progress-bar"
      style={{ scaleX: scrollYProgress }}
      aria-hidden="true"
    />
  );
}

/** Fills with the page, exactly in step with the scroll (see globals.css). */
export function ScrollProgressBar() {
  const shouldReduceMotion = usePrefersReducedMotion();
  const native = useScrollTimelineSupport();

  if (shouldReduceMotion) {
    return null;
  }

  return native ? (
    <div className="scroll-progress-bar" aria-hidden="true" />
  ) : (
    <ScriptedProgressBar />
  );
}
