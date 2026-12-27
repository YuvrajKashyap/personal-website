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
// Start painting ahead of the viewport, including the outer glow.
const PAINT_MARGIN = 128;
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
  let visible = false;

  const paint = (value: number) => {
    if (!visible || previous === value) return;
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
        word.toggleAttribute("data-moving", active);
      }
      if ((previous <= start && value <= start) || (previous >= end && value >= end)) {
        continue;
      }
      if (value <= start || value >= end) {
        // A jump can cross the entire word. Set its resting state with one
        // attribute. Only a word caught mid-sweep has inline styles to clear.
        word.toggleAttribute("data-read", value >= end);
        if (previous > start && previous < end) {
          word.style.transform = "";
          soft.style.opacity = "";
          mid.style.opacity = "";
          sharp.style.opacity = "";
          glow.style.opacity = "";
        }
        continue;
      }
      const t = (value - start) / (end - start);
      const focus = focusStage(t);
      word.style.transform = `translateY(${12 * (1 - t)}px)`;
      soft.style.opacity = String(focus.soft);
      mid.style.opacity = String(focus.mid);
      sharp.style.opacity = String(focus.sharp);
      glow.style.opacity = String(1 - Math.abs(2 * t - 1));
    }
    previous = value;
  };

  // Keep the spring running offscreen but remember the last painted value.
  // Catch up even when it has settled before the reader comes back.
  let from = 0;
  let to = 0;
  let pending = 0;
  const inRange = (y: number) => y >= from && y <= to;
  const catchUp = () => {
    pending = 0;
    paint(progress.get());
  };
  const onScroll = () => {
    const next = inRange(window.scrollY);
    // Other scroll listeners still need to read layout. Resume the sweep
    // after those reads and before the browser paints the returning text.
    if (next && !visible && !pending) pending = requestAnimationFrame(catchUp);
    visible = next;
  };
  const measure = () => {
    const box = root.getBoundingClientRect();
    const y = window.scrollY;
    from = box.top + y - document.documentElement.clientHeight - PAINT_MARGIN;
    to = box.bottom + y + PAINT_MARGIN;
    visible = inRange(y);
    paint(progress.get());
  };
  const observer = new ResizeObserver(measure);
  observer.observe(root);
  observer.observe(document.body);
  window.addEventListener("resize", measure);
  window.addEventListener("scroll", onScroll, { passive: true });
  const stop = progress.on("change", paint);
  return () => {
    stop();
    observer.disconnect();
    window.removeEventListener("resize", measure);
    window.removeEventListener("scroll", onScroll);
    cancelAnimationFrame(pending);
  };
}

function ReadWord({ word, first }: Readonly<{ word: string; first: boolean }>) {
  return (
    <span className="scroll-read-word" data-moving={first ? "" : undefined}>
      <span className="scroll-read-word-soft" aria-hidden="true">
        {word}
      </span>
      <span className="scroll-read-word-mid" aria-hidden="true">
        {word}
      </span>
      <span className="scroll-read-word-base">
        {word}
      </span>
      <span className="scroll-read-word-glow" aria-hidden="true">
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
