"use client";

import { createGeneratorEasing, generateLinearEasing, spring } from "motion/react";
import { useEffect, useRef, type CSSProperties } from "react";

import { usePrefersReducedMotion } from "@/lib/motion/use-prefers-reduced-motion";
import { useDesktopReplay } from "@/lib/motion/phone-visuals";
import { observeHeading } from "@/lib/motion/viewport-replay";
import { SECTION_REVEAL_MARGIN } from "@/components/motion/SectionRevealContext";

type SplitTextRevealProps = Readonly<{
  text: string;
  /** "rise": letters float up out of a blur. "flip": letters flip up from flat. */
  variant?: "rise" | "flip";
  /** Adds the gold hover-wave ripple on top of the entrance animation. */
  hoverWave?: boolean;
  className?: string;
}>;

// Motion samples each transform and opacity spring into the same CSS linear()
// curve. Sample once for the whole heading and let CSS stagger the letters.
function letterSpring(stiffness: number, damping: number, mass: number) {
  const { duration, ease } = createGeneratorEasing({ stiffness, damping, mass }, 100, spring);
  return {
    "--letter-duration": `${duration}s`,
    "--letter-spring": generateLinearEasing(ease, duration * 1000),
  } as CSSProperties;
}

const springs = {
  rise: letterSpring(340, 26, 0.8),
  flip: letterSpring(290, 19, 0.7),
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
  const replay = useDesktopReplay();
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const title = ref.current;
    if (!title || shouldReduceMotion) return;

    // Enter with the chapter, but don't replay a heading several screens
    // above the reader when they scroll back from the next chapter.
    const chapter = title.closest("[data-section-reveal-active]");
    if (chapter && replay) {
      const stop = observeHeading(title);
      const chars = title.querySelectorAll<HTMLElement>(".split-text-char");
      const finalChar = chars[chars.length - 1];
      const settle = (event: AnimationEvent) => {
        if (event.animationName === "letter-flip" && title.dataset.reveal === "enter") {
          title.dataset.reveal = "shown";
        }
      };
      finalChar?.addEventListener("animationend", settle);
      return () => {
        finalChar?.removeEventListener("animationend", settle);
        stop?.();
      };
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        const past = chapter && entry.boundingClientRect.top < 0;
        const visible = chapter ? entry.isIntersecting : entry.intersectionRatio >= 0.7;
        if (past) title.dataset.reveal = "shown";
        else if (visible && !title.dataset.reveal) title.dataset.reveal = "enter";
      },
      chapter ? { rootMargin: SECTION_REVEAL_MARGIN } : { threshold: 0.7 },
    );
    // Reversing inside the trigger margin must not cancel an entrance while
    // its letters are still in view. Only rearm below the actual viewport.
    const reset = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry.isIntersecting && entry.boundingClientRect.top >= 0) {
        delete title.dataset.reveal;
      }
    });
    observer.observe(chapter ?? title);
    reset.observe(chapter ?? title);
    return () => {
      observer.disconnect();
      reset.disconnect();
    };
  }, [shouldReduceMotion, replay]);

  if (shouldReduceMotion) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span
      ref={ref}
      data-replay={replay ? "" : undefined}
      className={`split-text split-text-${variant}${hoverWave ? " hover-wave" : ""}${className ? ` ${className}` : ""}`}
      style={springs[variant]}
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
                  <span
                    key={hoverWave ? undefined : `${char}-${index}`}
                    aria-hidden={hoverWave ? undefined : "true"}
                    className="split-text-char"
                    style={{ "--letter-delay": `${60 + (index - partIndex) * 38}ms` } as CSSProperties}
                  >
                    {char}
                  </span>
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
    </span>
  );
}
