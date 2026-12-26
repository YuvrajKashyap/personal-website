"use client";

import { useSpring, type MotionValue } from "motion/react";
import { Fragment, useLayoutEffect, useMemo, useRef } from "react";

import { focusStage } from "@/lib/motion/focus-stage";
import { usePrefersReducedMotion } from "@/lib/motion/use-prefers-reduced-motion";
import { useRangeProgress, type ScrollRange } from "@/lib/motion/use-scroll-range";

type ScrollReadTextProps = Readonly<{
  className?: string;
  text: string;
}>;

const SWEEP_WORDS = 6;
const ACTIVE_LAYER = "transform, opacity";
const readingRange: ScrollRange = ({ top }, height) => [
  top - height * 0.95,
  top - height * 0.3,
];

/** One spring drives the whole passage. Cache the four painted copies once. */
function followRead(root: HTMLElement, progress: MotionValue<number>) {
  const words = Array.from(
    root.querySelectorAll<HTMLElement>(".scroll-read-word"),
    (word) => {
      const [soft, mid, sharp, glow] = word.querySelectorAll("span");
      return { word, soft, mid, sharp, glow };
    },
  );
  const step = 1 / (words.length + SWEEP_WORDS);
  let previous = 0;

  const paint = (value: number) => {
    if (previous === value) return;
    // Include the one-word layer buffer and everything crossed since the
    // last update. A jump or reversal still settles every word it passes.
    const first = Math.floor(Math.min(previous, value) / step) - SWEEP_WORDS - 1;
    const last = Math.ceil(Math.max(previous, value) / step) + 1;
    for (let i = Math.max(0, first); i < words.length && i <= last; i++) {
      const { word, soft, mid, sharp, glow } = words[i];
      const start = i * step;
      const end = start + SWEEP_WORDS * step;
      const active = value > start - step && value < end + step;
      const wasActive = previous > start - step && previous < end + step;
      if (active !== wasActive) {
        const layer = active ? ACTIVE_LAYER : "auto";
        word.style.willChange = layer;
        soft.style.willChange = layer;
        mid.style.willChange = layer;
        sharp.style.willChange = layer;
        glow.style.willChange = layer;
      }
      if ((previous <= start && value <= start) || (previous >= end && value >= end)) {
        continue;
      }
      const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
      const focus = focusStage(t);
      word.style.transform = t === 1 ? "none" : `translateY(${12 * (1 - t)}px)`;
      soft.style.opacity = String(focus.soft);
      mid.style.opacity = String(focus.mid);
      sharp.style.opacity = String(focus.sharp);
      glow.style.opacity = String(1 - Math.abs(2 * t - 1));
    }
    previous = value;
  };

  paint(progress.get());
  return progress.on("change", paint);
}

function ReadWord({ word, first }: Readonly<{ word: string; first: boolean }>) {
  const willChange = first ? ACTIVE_LAYER : "auto";
  return (
    <span className="scroll-read-word" style={{ willChange, transform: "translateY(12px)" }}>
      <span
        className="scroll-read-word-soft"
        aria-hidden="true"
        style={{ opacity: 0.1, willChange }}
      >
        {word}
      </span>
      <span
        className="scroll-read-word-mid"
        aria-hidden="true"
        style={{ opacity: 0, willChange }}
      >
        {word}
      </span>
      <span className="scroll-read-word-base" style={{ opacity: 0, willChange }}>
        {word}
      </span>
      <span
        className="scroll-read-word-glow"
        aria-hidden="true"
        style={{ opacity: 0, willChange }}
      >
        {word}
      </span>
    </span>
  );
}

/**
 * Scroll-scrubbed reading reveal: words brighten left to right as the text
 * moves up the viewport, with a glowing accent edge that sweeps through the
 * words currently being "read". Blank lines in `text` start new paragraphs;
 * the sweep runs continuously across them.
 */
export function ScrollReadText({ className, text }: ScrollReadTextProps) {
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

  return (
    <AnimatedReadText key={text} className={className} text={text} paragraphs={paragraphs} />
  );
}

function AnimatedReadText({
  className,
  text,
  paragraphs,
}: ScrollReadTextProps & {
  paragraphs: readonly { words: string[]; offset: number }[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const scrollYProgress = useRangeProgress(ref, readingRange);
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 55,
    damping: 22,
    mass: 1,
  });

  useLayoutEffect(() => {
    if (ref.current) return followRead(ref.current, smoothProgress);
  }, [smoothProgress]);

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
              <ReadWord word={word} first={offset + index === 0} />
              {index < words.length - 1 ? " " : null}
            </Fragment>
          ))}
        </p>
      ))}
    </div>
  );
}
