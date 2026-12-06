"use client";

import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { Fragment, useMemo, useRef } from "react";

import { focusStage } from "@/lib/motion/focus-stage";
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

function ReadWord({ progress, step, start, word }: ReadWordProps) {
  const end = start + step * 6;
  const t = useTransform(progress, [start, end], [0, 1]);
  const y = useTransform(t, [0, 1], [12, 0]);
  const soft = useTransform(t, (value) => focusStage(value).soft);
  const mid = useTransform(t, (value) => focusStage(value).mid);
  const sharp = useTransform(t, (value) => focusStage(value).sharp);
  const glow = useTransform(
    progress,
    [start, start + step * 3, end],
    [0, 1, 0],
  );
  // Only the few words mid-read get their own GPU layers; a word that has not
  // started or has finished is plain painted text again. While it has a layer,
  // its fades and lift are composited, so a scroll frame repaints nothing.
  const layer = useTransform(progress, (value) =>
    value > start - step && value < end + step ? "transform, opacity" : "auto",
  );

  return (
    <motion.span className="scroll-read-word" style={{ y, willChange: layer }}>
      <motion.span
        className="scroll-read-word-soft"
        style={{ opacity: soft, willChange: layer }}
        aria-hidden="true"
      >
        {word}
      </motion.span>
      <motion.span
        className="scroll-read-word-mid"
        style={{ opacity: mid, willChange: layer }}
        aria-hidden="true"
      >
        {word}
      </motion.span>
      <motion.span
        className="scroll-read-word-base"
        style={{ opacity: sharp, willChange: layer }}
      >
        {word}
      </motion.span>
      <motion.span
        className="scroll-read-word-glow"
        style={{ opacity: glow, willChange: layer }}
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
