"use client";

import { motion, useTransform } from "motion/react";
import { useRef, type ReactNode } from "react";

import { usePrefersReducedMotion } from "@/lib/motion/use-prefers-reduced-motion";
import { useRangeProgress, type ScrollRange } from "@/lib/motion/use-scroll-range";

const driftRange: ScrollRange = ({ top, bottom }, viewport) => [top - viewport, bottom];

type ParallaxDriftProps = Readonly<{
  children: ReactNode;
  className?: string;
  /** Total vertical drift in px across the element's scroll range. */
  range?: number;
}>;

export function ParallaxDrift({
  children,
  className,
  range = 26,
}: ParallaxDriftProps) {
  const ref = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = usePrefersReducedMotion();
  const scrollYProgress = useRangeProgress(ref, driftRange, !shouldReduceMotion);
  const y = useTransform(scrollYProgress, [0, 1], [range, -range]);

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div className={className} ref={ref} style={{ y }}>
      {children}
    </motion.div>
  );
}
