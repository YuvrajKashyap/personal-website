"use client";

import { motion, useScroll, useSpring } from "motion/react";

import { usePrefersReducedMotion } from "@/lib/motion/use-prefers-reduced-motion";

export function ScrollProgressBar() {
  const shouldReduceMotion = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    mass: 0.3,
  });

  if (shouldReduceMotion) {
    return null;
  }

  return (
    <motion.div
      className="scroll-progress-bar"
      style={{ scaleX }}
      aria-hidden="true"
    />
  );
}
