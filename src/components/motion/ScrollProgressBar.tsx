"use client";

import { motion } from "motion/react";
import { useRef } from "react";

import { usePrefersReducedMotion } from "@/lib/motion/use-prefers-reduced-motion";
import { useRangeProgress, type ScrollRange } from "@/lib/motion/use-scroll-range";
import { useScrollTimelineSupport } from "@/lib/motion/use-scroll-timeline-support";

const pageRange: ScrollRange = (_, viewport) => [
  0,
  document.documentElement.scrollHeight - viewport,
];

/** Browsers without scroll timelines: the same bar, moved by script. */
function ScriptedProgressBar() {
  const ref = useRef<HTMLDivElement>(null);
  const scrollYProgress = useRangeProgress(ref, pageRange);
  return (
    <motion.div
      ref={ref}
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
