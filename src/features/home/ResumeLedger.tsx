"use client";

import {
  frame,
  motion,
  createGeneratorEasing,
  generateLinearEasing,
  spring,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useEffect, useRef, type CSSProperties, type PointerEvent, type RefObject } from "react";

import { usePrefersReducedMotion } from "@/lib/motion/use-prefers-reduced-motion";
import { observeRole } from "@/lib/motion/viewport-replay";
import { PHONE_VISUALS_QUERY, useDesktopReplay } from "@/lib/motion/phone-visuals";
import { armEntranceRows } from "@/lib/motion/entrance-rows";
import { useRangeProgress, useScrollRange, type ScrollRange } from "@/lib/motion/use-scroll-range";
import { useScrollTimelineSupport } from "@/lib/motion/use-scroll-timeline-support";
import { HoverWaveText } from "@/components/motion/HoverWaveText";
import { useSectionReveal } from "@/components/motion/SectionRevealContext";
import type { ResumeRole } from "@/features/experience/experience-content";
import { gravitationalEase } from "@/lib/motion/presets";

type ResumeLedgerProps = Readonly<{
  roles: readonly ResumeRole[];
}>;

// Sample the two original springs once, just as SplitTextReveal does.
// Roles share the curves and stagger their start times in CSS.
function pop(stiffness: number, damping: number) {
  const { duration, ease } = createGeneratorEasing({ stiffness, damping }, 100, spring);
  return `${duration}s ${generateLinearEasing(ease, duration * 1000)}`;
}
const timing = {
  "--node-pop": pop(320, 18),
  "--skill-pop": pop(340, 20),
  "--unseal-ease": `cubic-bezier(${gravitationalEase.join(",")})`,
} as CSSProperties;

/** Both the rail and its nodes follow these same viewport offsets. */
const ledgerScrollRange: ScrollRange = ({ top, bottom }, viewport) => [
  top - viewport * 0.85,
  bottom - viewport * 0.6,
];
const finishAt = 0.25;

type LedgerNodeProps = Readonly<{
  current?: boolean;
  progress: MotionValue<number>;
  positions: MotionValue<number[]>;
  index: number;
  reduceMotion: boolean;
}>;

/**
 * Timeline node that fills solid accent the moment the rail's comet reaches
 * it, popping in with a spring; scrolling back up drains it again in step
 * with the rail. Every node carries the pulse ring; ongoing roles are marked
 * separately by a small satellite dot orbiting the node.
 */
function LedgerNode({ current, progress, positions, index, reduceMotion }: LedgerNodeProps) {
  const reached = useTransform(() => {
    // Until the first measurement the node sits beyond the rail's end.
    const gap = progress.get() - (positions.get()[index] ?? 2);
    return Math.min(1, Math.max(0, (gap + 0.008) / 0.016));
  });
  const fill = useSpring(reached, { stiffness: 420, damping: 21, mass: 0.6 });

  return (
    <span className="resume-node" aria-hidden="true">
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
    </span>
  );
}

const pendingSpots = new WeakMap<HTMLElement, { x: number; y: number }>();

function trackSpotlight({ currentTarget: body, clientX, clientY }: PointerEvent<HTMLElement>) {
  const pending = pendingSpots.get(body);
  if (pending) {
    pending.x = clientX;
    pending.y = clientY;
    return;
  }

  const point = { x: clientX, y: clientY };
  pendingSpots.set(body, point);
  frame.read(() => {
    pendingSpots.delete(body);
    if (!body.isConnected) return;
    const spot = body.querySelector<HTMLElement>(".resume-entry-spotlight");
    if (!spot) return;
    const { left, top, width, height } = body.getBoundingClientRect();
    const x = point.x - left - width / 2;
    const y = point.y - top - height / 2;
    frame.render(() => {
      spot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    });
  });
}

// Only this listener needs the section context. Crossing the chapter
// boundary should not render every role, letter and spring again.
function LedgerReveal({
  ledgerRef,
  scrollYProgress,
  shouldReduceMotion,
}: Readonly<{
  ledgerRef: RefObject<HTMLDivElement | null>;
  scrollYProgress: MotionValue<number>;
  shouldReduceMotion: boolean;
}>) {
  const section = useSectionReveal();

  // Measure only outside the chapter so a resize mid-wipe cannot restart it.
  useEffect(() => {
    const ledger = ledgerRef.current;
    if (!ledger || section !== false || shouldReduceMotion) return;
    const prepare = () => {
      const viewport = document.documentElement.clientHeight;
      const [start, end] = ledgerScrollRange({ top: 0, bottom: ledger.clientHeight }, viewport);
      const entries = Array.from(ledger.querySelectorAll<HTMLElement>(".resume-entry"));
      armEntranceRows(entries, viewport + start + (end - start) * finishAt);
    };
    const observer = new ResizeObserver(prepare);
    observer.observe(ledger);
    window.addEventListener("resize", prepare);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", prepare);
    };
  }, [ledgerRef, section, shouldReduceMotion]);

  useEffect(() => {
    const ledger = ledgerRef.current;
    if (!ledger) return;
    if (shouldReduceMotion) {
      delete ledger.dataset.unseal;
      return;
    }
    if (section === null) {
      const observer = new IntersectionObserver(([entry]) => {
        ledger.dataset.unseal = entry.intersectionRatio >= 0.15 ? "enter" : "hidden";
      }, { threshold: 0.15 });
      observer.observe(ledger);
      return () => observer.disconnect();
    }

    // A jump past the first quarter finishes every stagger at once. Keep
    // roles readable on the way back, and only rearm above the chapter.
    let phase = ledger.dataset.unseal;
    const update = (progress: number) => {
      if (progress >= finishAt && phase !== "shown") {
        phase = ledger.dataset.unseal = "shown";
      } else if (progress === 0 && !section && phase !== "hidden") {
        phase = ledger.dataset.unseal = "hidden";
      } else if (section && (!phase || phase === "hidden")) {
        phase = ledger.dataset.unseal = "enter";
      }
    };
    update(scrollYProgress.get());
    return scrollYProgress.on("change", update);
  }, [ledgerRef, scrollYProgress, section, shouldReduceMotion]);

  return null;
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
  const desktop = useDesktopReplay();
  const replay = desktop && !shouldReduceMotion;
  const scrollYProgress = useRangeProgress(ref, ledgerScrollRange, !shouldReduceMotion);
  const positions = useMotionValue<number[]>([]);
  useEffect(() => {
    const ledger = ref.current;
    const rail = railRef.current;
    if (!ledger || !rail || shouldReduceMotion) return;
    const nodes = Array.from(ledger.querySelectorAll<HTMLElement>(".resume-node"));
    // ResizeObserver includes the initial layout. Read the rail just once
    // and publish all eight centers together before the browser paints.
    const observer = new ResizeObserver(() => {
      const box = rail.getBoundingClientRect();
      if (box.height === 0) return;
      positions.set(nodes.map((node) => {
        const rect = node.getBoundingClientRect();
        return (rect.top + rect.height / 2 - box.top) / box.height;
      }));
    });
    observer.observe(rail);
    return () => observer.disconnect();
  }, [positions, roles, shouldReduceMotion]);

  // The rail and comet track the scroll exactly. Scroll timelines in
  // globals.css drive them over this same range; elsewhere these values do.
  const native = useScrollTimelineSupport();
  // Measure the whole ledger, but only the rail's two children consume
  // these offsets. Inheriting them through every role forces a restyle.
  useScrollRange(ref, ledgerScrollRange, native && !shouldReduceMotion, "rendered", railRef);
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

    // A role can cross the entire screen before its 520 ms fade ends.
    // Let distant rows settle immediately and pause their satellite and
    // pulse. Leave room for the node glow and the body's negative margins.
    const phone = window.matchMedia(PHONE_VISUALS_QUERY);
    const proximity = new IntersectionObserver((records) => {
      for (const record of records) {
        record.target.toggleAttribute("data-away", !record.isIntersecting);
      }
    }, { rootMargin: "56px 0px" });
    const resetProximity = () => {
      proximity.disconnect();
      proximity.takeRecords();
      entries.forEach((entry) => entry.removeAttribute("data-away"));
    };
    const syncProximity = () => {
      if (phone.matches) resetProximity();
      else entries.forEach((entry) => proximity.observe(entry));
    };
    syncProximity();
    phone.addEventListener("change", syncProximity);

    return () => {
      phone.removeEventListener("change", syncProximity);
      resetProximity();
      observer.disconnect();
      delete ledger.dataset.focusReady;
    };
  }, [shouldReduceMotion, roles]);

  return (
    <div ref={ref} className="resume-ledger" data-replay={replay ? "" : undefined} style={timing}>
      {!replay && (
        <LedgerReveal
          ledgerRef={ref}
          scrollYProgress={scrollYProgress}
          shouldReduceMotion={shouldReduceMotion}
        />
      )}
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

      {roles.map((entry, index) => (
        <article
          key={entry.id}
          ref={replay ? observeRole : undefined}
          className="resume-entry"
          style={replay ? undefined : { "--role-delay": `${140 + index * 280}ms` } as CSSProperties}
        >
          <LedgerNode
            current={entry.current}
            progress={scrollYProgress}
            positions={positions}
            index={index}
            reduceMotion={shouldReduceMotion ?? false}
          />

          <div className="resume-entry-when">
            <p className="resume-entry-period">{entry.period}</p>
            {entry.current ? (
              <p className="resume-entry-live">Active</p>
            ) : null}
          </div>

          <div className="resume-entry-body" onPointerMove={trackSpotlight}>
            <span aria-hidden="true" className="resume-entry-spotlight" />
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
                {entry.skills.map((skill, skillIndex) => (
                  <li key={skill} style={{ "--skill-delay": `${skillIndex * 80}ms` } as CSSProperties}>
                    {skill}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
