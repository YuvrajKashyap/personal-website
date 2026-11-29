"use client";

import { MotionConfig } from "motion/react";
import { useEffect } from "react";

import { slowRevealTransition } from "@/lib/motion/presets";

export function MotionSystemProvider({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  useEffect(() => {
    document.documentElement.dataset.motionReady = "true";
    return () => { delete document.documentElement.dataset.motionReady; };
  }, []);

  return (
    <MotionConfig reducedMotion="user" transition={slowRevealTransition}>
      {children}
    </MotionConfig>
  );
}
