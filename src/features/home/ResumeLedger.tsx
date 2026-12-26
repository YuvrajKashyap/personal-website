"use client";

import {
  motion,
  useAnimationControls,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useEffect, useRef, type PointerEvent, type RefObject } from "react";

import { usePrefersReducedMotion } from "@/lib/motion/use-prefers-reduced-motion";
import { useRangeProgress, useScrollRange, type ScrollRange } from "@/lib/motion/use-scroll-range";
import { useScrollTimelineSupport } from "@/lib/motion/use-scroll-timeline-support";
import { HoverWaveText } from "@/components/motion/HoverWaveText";
import { useSectionReveal } from "@/components/motion/SectionRevealContext";
import type { ResumeRole } from "@/features/experience/experience-content";
import { gravitationalEase } from "@/lib/motion/presets";

type ResumeLedgerProps = Readonly<{
  roles: readonly ResumeRole[];
}>;

// The ledger orchestrates the whole section. No role toggles on its own.
const ledgerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.28, delayChildren: 0.08 },
  },
};

const entryVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.16, delayChildren: 0.06 },
  },
};

// Classy "dossier unseal": the whole role body wipes in left-to-right,
// emerging slightly from the timeline rail — no per-letter reveal. Its skill
// chips settle in afterwards as a quiet finishing flourish. Kept to
// GPU-friendly transform + opacity (plus the clip wipe) — no animated blur,
// which was the source of the scroll jank.
const bodyVariants = {
  hidden: {
    opacity: 0,
    transform: "translateX(-18px)",
    clipPath: "inset(0 100% 0 0 round 1rem)",
  },
  visible: {
    opacity: 1,
    transform: "translateX(0px)",
    clipPath: "inset(0 0% 0 0 round 1rem)",
    transition: {
      duration: 1.15,
      ease: gravitationalEase,
      opacity: { duration: 0.75, ease: gravitationalEase },
      delayChildren: 0.7,
      staggerChildren: 0.08,
    },
  },
};

const whenVariants = {
  hidden: { opacity: 0, transform: "translateX(16px)" },
  visible: {
    opacity: 1,
    transform: "translateX(0px)",
    transition: { duration: 0.85, ease: gravitationalEase },
  },
};

const chipVariants = {
  hidden: { opacity: 0, transform: "translateY(10px) scale(0.92)" },
  visible: {
    opacity: 1,
    transform: "translateY(0px) scale(1)",
    transition: { type: "spring" as const, stiffness: 340, damping: 20 },
  },
};

const nodeVariants = {
  hidden: { transform: "scale(0)", opacity: 0 },
  visible: {
    transform: "scale(1)",
    opacity: 1,
    transition: { type: "spring" as const, stiffness: 320, damping: 18 },
  },
};

/** Both the rail and its nodes follow these same viewport offsets. */
const ledgerScrollRange: ScrollRange = ({ top, bottom }, viewport) => [
  top - viewport * 0.85,
  bottom - viewport * 0.6,
];

type LedgerNodeProps = Readonly<{
  current?: boolean;
  progress: MotionValue<number>;
  railRef: RefObject<HTMLSpanElement | null>;
  reduceMotion: boolean;
}>;

/**
 * Timeline node that fills solid accent the moment the rail's comet reaches
 * it, popping in with a spring; scrolling back up drains it again in step
 * with the rail. Every node carries the pulse ring; ongoing roles are marked
 * separately by a small satellite dot orbiting the node. Each node measures
 * its own fraction along the rail so the fill always matches the comet.
 */
function LedgerNode({ current, progress, railRef, reduceMotion }: LedgerNodeProps) {
  const nodeRef = useRef<HTMLSpanElement>(null);
  // Start beyond the rail's end so nothing fills before measurement.
  const frac = useMotionValue(2);

  useEffect(() => {
    const node = nodeRef.current;
    const rail = railRef.current;

    if (!node || !rail) {
      return undefined;
    }

    function measure() {
      if (!node || !rail) {
        return;
      }

      const railRect = rail.getBoundingClientRect();
      const nodeRect = node.getBoundingClientRect();

      if (railRect.height > 0) {
        frac.set(
          (nodeRect.top + nodeRect.height / 2 - railRect.top) /
            railRect.height,
        );
      }
    }

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(rail);

    return () => observer.disconnect();
  }, [frac, railRef]);

  const reached = useTransform(() => {
    const gap = progress.get() - frac.get();
    return Math.min(1, Math.max(0, (gap + 0.008) / 0.016));
  });
  const fill = useSpring(reached, { stiffness: 420, damping: 21, mass: 0.6 });

  return (
    <motion.span
      ref={nodeRef}
      className="resume-node"
      variants={nodeVariants}
      aria-hidden="true"
    >
      <motion.span
        className="resume-node-fill"
        style={reduceMotion ? { opacity: 1, scale: 1 } : { opacity: fill, scale: fill }}
      />
      <motion.span
        className="resume-node-pulse-gate"
        style={reduceMotion ? undefined : { opacity: fill }}
      >
        <span className="resume-node-pulse" />
      </motion.span>
      {current ? (
        <span className="resume-node-orbit">
          <span className="resume-node-orbit-dot" />
        </span>
      ) : null}
    </motion.span>
  );
}

function trackSpotlight(event: PointerEvent<HTMLElement>) {
  const bounds = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty(
    "--spot-x",
    `${event.clientX - bounds.left}px`,
  );
  event.currentTarget.style.setProperty(
    "--spot-y",
    `${event.clientY - bounds.top}px`,
  );
}

/**
 * Resume-style experience ledger: a scroll-drawn timeline rail with a comet
 * head, nodes that pop as each role reveals, roles that unseal from the rail
 * with a clip-wipe, staggered bullets and skill chips, and a cursor-tracking
 * spotlight per entry. Roles cascade on the approach from above and stay
 * readable when returning from later chapters.
 */
export function ResumeLedger({ roles }: ResumeLedgerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLSpanElement>(null);
  const shouldReduceMotion = usePrefersReducedMotion();
  const section = useSectionReveal();
  const sectionDriven = section !== null;
  const scrollYProgress = useRangeProgress(ref, ledgerScrollRange, !shouldReduceMotion);
  const entrance = useAnimationControls();
  const phase = useRef<"hidden" | "entering" | "shown">("hidden");
  useEffect(() => {
    if (shouldReduceMotion || section === null) {
      phase.current = "hidden";
      return;
    }

    // Use the rail's existing measurement. A jump past its first quarter
    // can already put several roles on screen ahead of their delays. Finish
    // the wipe and chips together, including any springs still in flight.
    const update = (progress: number) => {
      if (progress >= 0.25 && phase.current !== "shown") {
        phase.current = "shown";
        void entrance.start("visible", { type: false });
      } else if (progress === 0 && !section && phase.current !== "hidden") {
        phase.current = "hidden";
        void entrance.start("hidden", { type: false });
      } else if (section && phase.current === "hidden") {
        phase.current = "entering";
        void entrance.start("visible");
      }
    };
    update(scrollYProgress.get());
    return scrollYProgress.on("change", update);
  }, [entrance, scrollYProgress, section, shouldReduceMotion]);

  // The rail and comet track the scroll exactly. Scroll timelines in
  // globals.css drive them over this same range; elsewhere these values do.
  const native = useScrollTimelineSupport();
  useScrollRange(ref, ledgerScrollRange, native && !shouldReduceMotion);
  const cometY = useTransform(scrollYProgress, (value) => `${value * 100}%`);

  // Reading focus: roles inside the middle band of the viewport stay at full
  // strength while the ones above and below fall back, like depth of field.
  useEffect(() => {
    const ledger = ref.current;
    if (!ledger || shouldReduceMotion) return undefined;

    const entries = ledger.querySelectorAll<HTMLElement>(".resume-entry");
    const observer = new IntersectionObserver(
      (records) => {
        for (const record of records) {
          (record.target as HTMLElement).dataset.focus = record.isIntersecting
            ? "true"
            : "false";
        }
      },
      { rootMargin: "-24% 0px -24% 0px" },
    );
    entries.forEach((entry) => observer.observe(entry));
    ledger.dataset.focusReady = "true";

    return () => {
      observer.disconnect();
      delete ledger.dataset.focusReady;
    };
  }, [shouldReduceMotion, roles]);

  return (
    <motion.div
      // The server cannot know the motion preference, so it renders the entrance
      // pose. Reduced-motion visitors get a remount straight to rest.
      key={shouldReduceMotion ? "still" : "animated"}
      ref={ref}
      className="resume-ledger"
      initial={shouldReduceMotion ? false : "hidden"}
      // With reduced motion nothing is driven, so the roles' clip wipe, which
      // MotionConfig does not skip, never runs and every role stays at rest.
      animate={shouldReduceMotion || !sectionDriven ? undefined : entrance}
      whileInView={shouldReduceMotion || sectionDriven ? undefined : "visible"}
      viewport={sectionDriven ? undefined : { amount: 0.15, once: false }}
      variants={shouldReduceMotion ? undefined : ledgerVariants}
    >
      <span ref={railRef} className="resume-rail" aria-hidden="true">
        <motion.span
          className="resume-rail-fill"
          style={shouldReduceMotion || native ? undefined : { scaleY: scrollYProgress }}
        />
        {shouldReduceMotion ? null : (
          <motion.span
            className="resume-rail-comet-track"
            style={native ? undefined : { y: cometY }}
          >
            <span className="resume-rail-comet" />
          </motion.span>
        )}
      </span>

      {roles.map((entry) => (
        <motion.article
          key={entry.id}
          className="resume-entry"
          variants={entryVariants}
        >
          <LedgerNode
            current={entry.current}
            progress={scrollYProgress}
            railRef={railRef}
            reduceMotion={shouldReduceMotion ?? false}
          />

          <motion.div className="resume-entry-when" variants={whenVariants}>
            <p className="resume-entry-period">{entry.period}</p>
            {entry.current ? (
              <p className="resume-entry-live">Active</p>
            ) : null}
          </motion.div>

          <motion.div
            className="resume-entry-body"
            variants={bodyVariants}
            onPointerMove={trackSpotlight}
          >
            <h3>
              <HoverWaveText text={entry.role} />
            </h3>
            <p className="resume-entry-org">{entry.organization}</p>
            {entry.bullets.length > 0 && (
              <ul className="resume-entry-points">
                {entry.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            )}
            {entry.skills.length > 0 && (
              <ul className="resume-entry-skills" aria-label="Skills used">
                {entry.skills.map((skill) => (
                  <motion.li key={skill} variants={chipVariants}>
                    {skill}
                  </motion.li>
                ))}
              </ul>
            )}
          </motion.div>
        </motion.article>
      ))}
    </motion.div>
  );
}
