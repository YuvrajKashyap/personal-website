"use client";

import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { Fragment, useMemo, useRef } from "react";

import { usePrefersReducedMotion } from "@/lib/motion/use-prefers-reduced-motion";

type ScrollReadTextProps = Readonly<{
  className?: string;
  text: string;
}>;

type ReadWordProps = Readonly<{
  progress: MotionValue<number>;
  step: number;
  start: number;
  word: string;
}>;

// The glow's own halo, as in .scroll-read-word-glow.
const GLOW_HALO = [18, 42];

/**
 * A soft blur drawn as a text shadow: the letters' fill is hidden and a
 * blurred copy of them is painted in their colour. A shadow blur of 2r looks
 * like filter: blur(r). Safari draws filters through offscreen images that,
 * while these words animated, sampled stray pixels and left long vertical
 * lines across the paragraph (dark in light mode, purple in dark mode); text
 * shadows never take that path.
 */
function blurShadow(blur: number, halo: readonly number[] = []) {
  const radius = blur * 2;
  // A blurred halo widens in quadrature: hypot(halo, 2r).
  const parts = halo.map(
    (size) => `0 0 ${Math.hypot(size, radius).toFixed(2)}px var(--glow-primary)`,
  );
  if (isBlurred(blur)) parts.unshift(`0 0 ${radius.toFixed(2)}px currentcolor`);
  return parts.length > 0 ? parts.join(", ") : "none";
}

/** Below this the shadow copy and solid text look the same; use solid text. */
function isBlurred(blur: number) {
  return blur >= 0.05;
}

function ReadWord({ progress, step, start, word }: ReadWordProps) {
  const end = start + step * 6;
  const opacity = useTransform(progress, [start, end], [0.1, 1]);
  const y = useTransform(progress, [start, end], [12, 0]);
  const blur = useTransform(progress, [start, end], [7, 0]);
  // While blurred, the letters are drawn only by their shadow copy.
  const fill = useTransform(blur, (value) => (isBlurred(value) ? "transparent" : "currentcolor"));
  const baseShadow = useTransform(blur, (value) => blurShadow(value));
  const glowShadow = useTransform(blur, (value) => blurShadow(value, GLOW_HALO));
  const glow = useTransform(
    progress,
    [start, start + step * 3, end],
    [0, 1, 0],
  );

  return (
    <motion.span className="scroll-read-word" style={{ y }}>
      <motion.span
        className="scroll-read-word-base"
        style={{ opacity, WebkitTextFillColor: fill, textShadow: baseShadow }}
      >
        {word}
      </motion.span>
      <motion.span
        className="scroll-read-word-glow"
        style={{ opacity: glow, WebkitTextFillColor: fill, textShadow: glowShadow }}
        aria-hidden="true"
      >
        {word}
      </motion.span>
    </motion.span>
  );
}

/**
 * Scroll-scrubbed reading reveal: words brighten left to right as the text
 * moves up the viewport, with a glowing accent edge that sweeps through the
 * words currently being "read". Blank lines in `text` start new paragraphs;
 * the sweep runs continuously across them.
 */
export function ScrollReadText({ className, text }: ScrollReadTextProps) {
  const ref = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = usePrefersReducedMotion();
  const paragraphs = useMemo(() => {
    const blocks = text
      .split(/\n\s*\n/)
      .map((block) => block.split(/\s+/).filter(Boolean));

    return blocks.map((words, index) => ({
      words,
      offset: blocks
        .slice(0, index)
        .reduce((count, prior) => count + prior.length, 0),
    }));
  }, [text]);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.95", "start 0.3"],
  });
  // Wheel scrolling is stepped; the spring turns those steps into a smooth,
  // trailing read so the sweep never stutters.
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 55,
    damping: 22,
    mass: 1,
  });

  if (shouldReduceMotion) {
    return (
      <div className={`scroll-read-text ${className ?? ""}`}>
        {paragraphs.map(({ words }, index) => (
          <p key={index} className="scroll-read-paragraph">
            {words.join(" ")}
          </p>
        ))}
      </div>
    );
  }

  const totalWords = paragraphs.reduce(
    (count, { words }) => count + words.length,
    0,
  );
  const step = 1 / (totalWords + 6);

  return (
    <div ref={ref} className={`scroll-read-text ${className ?? ""}`}>
      <span className="scroll-read-sr">{text}</span>
      {paragraphs.map(({ words, offset }, paragraphIndex) => (
        <p
          key={paragraphIndex}
          className="scroll-read-paragraph"
          aria-hidden="true"
        >
          {words.map((word, index) => (
            <Fragment key={`${word}-${index}`}>
              <ReadWord
                progress={smoothProgress}
                step={step}
                start={(offset + index) * step}
                word={word}
              />
              {index < words.length - 1 ? " " : null}
            </Fragment>
          ))}
        </p>
      ))}
    </div>
  );
}
