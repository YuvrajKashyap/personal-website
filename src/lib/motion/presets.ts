import type { Transition, Variants } from "motion/react";

export const gravitationalEase = [0.16, 1, 0.3, 1] as const;
export const orbitalEase = [0.22, 0.8, 0.28, 1] as const;
export const signalEase = [0.4, 0, 0.2, 1] as const;

export const softSpring: Transition = {
  type: "spring",
  stiffness: 180,
  damping: 24,
  mass: 0.9,
};

export const slowRevealTransition: Transition = {
  duration: 0.72,
  ease: gravitationalEase,
};

export const fastInteractionTransition: Transition = {
  duration: 0.18,
  ease: signalEase,
};

export const staggerContainer: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.08,
    },
  },
};

// Motion can hand a complete transform to the browser. Separate y values
// require a JavaScript style update on every frame of every section reveal.
// Clear the identity transform at rest to release its stacking context.
export const fadeUp: Variants = {
  hidden: {
    opacity: 0,
    transform: "translateY(18px)",
  },
  visible: {
    opacity: 1,
    transform: "translateY(0px)",
    transitionEnd: { transform: "none" },
  },
};

export const fadeIn: Variants = {
  hidden: {
    opacity: 0,
  },
  visible: {
    opacity: 1,
  },
};

export const scaleSoft: Variants = {
  hidden: {
    opacity: 0,
    scale: 0.975,
  },
  visible: {
    opacity: 1,
    scale: 1,
  },
};

export const blurIn: Variants = {
  hidden: {
    opacity: 0,
    filter: "blur(8px)",
    transform: "translateY(12px)",
  },
  visible: {
    opacity: 1,
    filter: "blur(0px)",
    transform: "translateY(0px)",
    // A zero-radius filter can keep the moving portrait in a blur pass.
    transitionEnd: { filter: "none", transform: "none" },
  },
};

export const orbitalNodeReveal: Variants = {
  hidden: {
    opacity: 0,
  },
  visible: (index: number = 0) => ({
    opacity: 1,
    transition: {
      ...slowRevealTransition,
      delay: 0.28 + index * 0.045,
    },
  }),
};

export const orbitalLineReveal: Variants = {
  hidden: {
    opacity: 0,
  },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.9,
      ease: orbitalEase,
      delay: 0.2,
    },
  },
};

export const chipReveal: Variants = {
  hidden: {
    opacity: 0,
    y: 10,
    scale: 0.985,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
  },
};

export const ctaReveal: Variants = {
  hidden: {
    opacity: 0,
    transform: "translateY(12px)",
  },
  visible: {
    opacity: 1,
    transform: "translateY(0px)",
    transitionEnd: { transform: "none" },
  },
};

export const scrollCueMotion = {
  initial: {
    opacity: 0,
    y: 8,
  },
  animate: {
    opacity: 1,
    y: 0,
  },
  // The line's pulse is a CSS animation; see home-scroll-cue-pulse.
};

export const reducedMotionReveal: Variants = {
  hidden: {
    opacity: 1,
    filter: "none",
    scale: 1,
    y: 0,
  },
  visible: {
    opacity: 1,
    filter: "none",
    scale: 1,
    y: 0,
  },
};

export function getRevealTransition(delay = 0): Transition {
  return {
    ...slowRevealTransition,
    delay,
  };
}
