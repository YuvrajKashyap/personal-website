"use client";

import { useEffect, useRef, useState } from "react";

import { usePrefersReducedMotion } from "@/lib/motion/use-prefers-reduced-motion";
import { homeContent } from "@/features/home/home-content";
import { useHeroActivity } from "@/features/home/useHeroActivity";

type TypingPhase = "typing" | "holding" | "deleting";

const typeDelayMs = 44;
const deleteDelayMs = 24;
const holdDelayMs = 1450;
const restartDelayMs = 260;
const EMPTY = "\u00A0";

function shuffleLineIndexes(length: number, avoidFirstIndex?: number) {
  const indexes = Array.from({ length }, (_, index) => index);

  for (let index = indexes.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [indexes[index], indexes[randomIndex]] = [indexes[randomIndex], indexes[index]];
  }

  if (indexes.length > 1 && indexes[0] === avoidFirstIndex) {
    const swapIndex = 1 + Math.floor(Math.random() * (indexes.length - 1));
    [indexes[0], indexes[swapIndex]] = [indexes[swapIndex], indexes[0]];
  }

  return indexes;
}

type TypingState = {
  order: number[];
  ready: boolean;
  index: number;
  length: number;
  phase: TypingPhase;
};

/**
 * Types, holds and deletes the hero's lines one character at a time.
 *
 * Each character is written straight into the text node rather than through
 * React state: a keystroke every 24-44ms used to re-render the page from the
 * root down to this line, about 25 renders a second, all while the reader was
 * scrolling out of the hero. React now renders only when the whole line
 * changes, for the screen-reader copy.
 */
export function HeroRotatingText({
  className,
}: Readonly<{
  className?: string;
}>) {
  const shouldReduceMotion = usePrefersReducedMotion();
  const textRef = useRef<HTMLParagraphElement>(null);
  const valueRef = useRef<HTMLSpanElement>(null);
  const isHeroActive = useHeroActivity(textRef);
  const lines = homeContent.bodyLines;
  const stateRef = useRef<TypingState>({
    order: Array.from({ length: lines.length }, (_, index) => index),
    ready: false,
    index: 0,
    length: 0,
    phase: "typing",
  });
  const [currentLine, setCurrentLine] = useState<string>(lines[0]);

  useEffect(() => {
    if (!isHeroActive) {
      return undefined;
    }

    const state = stateRef.current;
    const lineOf = () => lines[state.order[state.index] ?? 0] ?? lines[0];
    // React rendered the text node once (a non-breaking space); writing its
    // value keeps React's node in place, so its later renders leave it alone.
    const show = () => {
      const node = valueRef.current?.firstChild;
      if (!node) return;
      const visible = lineOf().slice(0, state.length) || EMPTY;
      if (node.nodeValue !== visible) node.nodeValue = visible;
    };

    let timeout = 0;
    const schedule = (step: () => void, delay: number) => {
      timeout = window.setTimeout(() => {
        step();
        tick();
      }, delay);
    };

    function tick() {
      if (!state.ready) {
        schedule(() => {
          state.order = shuffleLineIndexes(lines.length);
          state.index = 0;
          state.length = 0;
          state.phase = "typing";
          state.ready = true;
          setCurrentLine(lineOf());
          show();
        }, 0);
        return;
      }

      if (shouldReduceMotion) {
        return;
      }

      const line = lineOf();

      if (state.phase === "typing") {
        const done = state.length >= line.length;
        schedule(
          () => {
            if (done) state.phase = "holding";
            else state.length += 1;
            show();
          },
          done ? holdDelayMs : typeDelayMs,
        );
        return;
      }

      if (state.phase === "holding") {
        schedule(() => {
          state.phase = "deleting";
        }, restartDelayMs);
        return;
      }

      if (state.length <= 0) {
        schedule(() => {
          const nextIndex = state.index + 1;
          if (nextIndex >= state.order.length) {
            state.order = shuffleLineIndexes(lines.length, state.order[state.index]);
            state.index = 0;
          } else {
            state.index = nextIndex;
          }
          state.phase = "typing";
          setCurrentLine(lineOf());
          show();
        }, restartDelayMs);
        return;
      }

      schedule(() => {
        state.length = Math.max(0, state.length - 1);
        show();
      }, deleteDelayMs);
    }

    show();
    tick();

    return () => window.clearTimeout(timeout);
  }, [isHeroActive, lines, shouldReduceMotion]);

  return (
    <p
      className={`hero-rotating-text text-body-large text-pretty${
        className ? ` ${className}` : ""
      }`}
      ref={textRef}
    >
      <span className="visually-hidden">{currentLine}</span>
      {shouldReduceMotion ? (
        <span aria-hidden="true" className="hero-rotating-text__value">
          {currentLine}
        </span>
      ) : (
        <span aria-hidden="true" className="hero-rotating-text__value" ref={valueRef}>
          {EMPTY}
        </span>
      )}
      {shouldReduceMotion ? null : (
        <span aria-hidden="true" className="hero-rotating-text__cursor" />
      )}
    </p>
  );
}
