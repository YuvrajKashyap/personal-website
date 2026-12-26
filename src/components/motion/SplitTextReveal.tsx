"use client";

import { motion, type Variants } from "motion/react";
import type { CSSProperties } from "react";

import { usePrefersReducedMotion } from "@/lib/motion/use-prefers-reduced-motion";
import { useSectionReveal } from "@/components/motion/SectionRevealContext";

type SplitTextRevealProps = Readonly<{
  text: string;
  /** "rise": letters float up out of a blur. "flip": letters flip up from flat. */
  variant?: "rise" | "flip";
  /** Adds the gold hover-wave ripple on top of the entrance animation. */
  hoverWave?: boolean;
  className?: string;
}>;

const containerVariants: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.038, delayChildren: 0.06 },
  },
};

// A complete transform lets Motion hand the spring to the browser instead
// of assembling and writing one transform per glyph on every scroll frame.
const charVariants: Record<"rise" | "flip", Variants> = {
  rise: {
    hidden: { transform: "translateY(0.85em)", opacity: 0, filter: "blur(8px)" },
    visible: {
      transform: "translateY(0em)",
      opacity: 1,
      filter: "blur(0px)",
      transition: {
        type: "spring",
        stiffness: 340,
        damping: 26,
        mass: 0.8,
        // Springs overshoot; a negative blur is an invalid keyframe. Tween
        // the filter while the transform keeps its spring.
        filter: { type: "tween", duration: 0.4, ease: "easeOut" },
      },
    },
  },
  flip: {
    hidden: { transform: "translateY(0.3em) rotateX(-95deg)", opacity: 0 },
    visible: {
      transform: "translateY(0em) rotateX(0deg)",
      opacity: 1,
      transition: { type: "spring", stiffness: 290, damping: 19, mass: 0.7 },
    },
  },
};

/** Words with the index of their first letter, so the stagger keeps its order. */
function splitWords(text: string) {
  const words: { part: string; start: number }[] = [];
  let start = 0;
  for (const part of text.split(" ")) {
    words.push({ part, start });
    start += Array.from(part).length + 1;
  }
  return words;
}

/**
 * Per-letter scroll-triggered reveal: "rise" floats letters up out of a blur,
 * "flip" swings them up from flat like tiles, both staggered left-to-right.
 * With `hoverWave`, letters also ripple gold on hover (the wave lives on a
 * wrapper span so it never conflicts with the entrance transform).
 */
export function SplitTextReveal({
  text,
  variant = "rise",
  hoverWave = false,
  className,
}: SplitTextRevealProps) {
  const shouldReduceMotion = usePrefersReducedMotion();
  const section = useSectionReveal();
  const sectionDriven = section !== null;

  if (shouldReduceMotion) {
    return <span className={className}>{text}</span>;
  }

  return (
    <motion.span
      className={`split-text split-text-${variant}${hoverWave ? " hover-wave" : ""}${className ? ` ${className}` : ""}`}
      initial="hidden"
      animate={sectionDriven ? (section ? "visible" : "hidden") : undefined}
      whileInView={sectionDriven ? undefined : "visible"}
      viewport={sectionDriven ? undefined : { once: false, amount: 0.7 }}
      variants={containerVariants}
      aria-label={text}
    >
      {/* Letters are inline-blocks; grouping them by word keeps a narrow
          screen from breaking a line in the middle of one. */}
      {splitWords(text).map(({ part, start }, partIndex, parts) => {
        return (
          <span
            key={`${part}-${start}`}
            aria-hidden={hoverWave ? "true" : undefined}
          >
            <span className="split-text-word">
              {Array.from(part).map((char, offset) => {
                const index = start + offset;
                const glyph = (
                  <motion.span
                    key={hoverWave ? undefined : `${char}-${index}`}
                    aria-hidden={hoverWave ? undefined : "true"}
                    className="split-text-char"
                    variants={charVariants[variant]}
                  >
                    {char}
                  </motion.span>
                );

                return hoverWave ? (
                  <span
                    key={`${char}-${index}`}
                    className="hover-wave-char"
                    style={{ "--wave-i": index } as CSSProperties}
                  >
                    {glyph}
                  </span>
                ) : (
                  glyph
                );
              })}
            </span>
            {partIndex < parts.length - 1 ? " " : null}
          </span>
        );
      })}
    </motion.span>
  );
}
