"use client";

import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useVelocity,
  type MotionValue,
} from "motion/react";
import {
  Fragment,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";

import { usePrefersReducedMotion } from "@/lib/motion/use-prefers-reduced-motion";
import { useRangeProgress, type ScrollRange } from "@/lib/motion/use-scroll-range";
import { useScrollTimelineSupport } from "@/lib/motion/use-scroll-timeline-support";

const WIDE_QUERY = "(min-width: 900px)";
const PATH_SEGMENT_HEIGHT = 384;
const PATH_EFFECT_PADDING = 24;
const PATH_LANE_PADDING = 32;

function subscribeToWide(callback: () => void) {
  const mediaQuery = window.matchMedia(WIDE_QUERY);
  mediaQuery.addEventListener("change", callback);
  return () => mediaQuery.removeEventListener("change", callback);
}

function getWideSnapshot() {
  return window.matchMedia(WIDE_QUERY).matches;
}

function getWideServerSnapshot() {
  return false;
}

type PathPoint = Readonly<{ x: number; y: number }>;

type PathAnchor = Readonly<{ x: number; y: number; frac: number }>;

type PathGeometry = Readonly<{
  width: number;
  height: number;
  laneStart: number;
  laneWidth: number;
  d: string;
  total: number;
  anchors: readonly PathAnchor[];
  pointAt: (progress: number) => PathPoint;
  fracAtY: (y: number) => number;
}>;

type PathSegment = Readonly<{
  start: number;
  end: number;
  renderStart: number;
  renderEnd: number;
}>;

type PathLayout = Readonly<{
  width: number;
  height: number;
  anchorPoints: readonly PathPoint[];
  points: readonly PathPoint[];
  signature: string;
}>;

/** How far down the layer the path starts, and how far up it stops. */
const PATH_TOP = 6;
const PATH_BOTTOM = 48;
/** The path fades in over this much of its start (matches globals.css). */
const PATH_FADE = 170;
/** Spacing of the traveler's keyframes; the path is almost straight over it. */
const PATH_KEYFRAME_STEP = 32;

function createPathSegments(geometry: PathGeometry) {
  const segments: PathSegment[] = [];
  let start = 0;

  while (start < geometry.height) {
    const end = Math.min(geometry.height, start + PATH_SEGMENT_HEIGHT);

    segments.push({
      start,
      end,
      renderStart: Math.max(0, start - PATH_EFFECT_PADDING),
      renderEnd: Math.min(geometry.height, end + PATH_EFFECT_PADDING),
    });
    start = end;
  }

  return segments;
}

function catmullRomPath(points: readonly PathPoint[]) {
  if (points.length < 2) {
    return "";
  }

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;

  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[index - 1] ?? points[index];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[index + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  return d;
}

function measurePathLayout(parent: HTMLElement): PathLayout | null {
  const chapters = parent.querySelectorAll<HTMLElement>(".home-chapter");

  if (chapters.length === 0) {
    return null;
  }

  const parentRect = parent.getBoundingClientRect();
  const width = parent.clientWidth;
  // Not scrollHeight: that counts the path itself, so a path drawn for a
  // taller page would keep the next one from ever getting shorter.
  const height = parent.clientHeight;
  const grid = parent.querySelector<HTMLElement>(".home-chapter-grid");
  const gridLeft = grid
    ? grid.getBoundingClientRect().left - parentRect.left
    : 96;
  const base = Math.max(26, gridLeft - 34);
  const swing = Math.min(base + 108, width * 0.24);

  const anchorPoints: PathPoint[] = [];
  chapters.forEach((chapter, index) => {
    const top = chapter.getBoundingClientRect().top - parentRect.top;
    anchorPoints.push({
      x: index % 2 === 0 ? base : swing,
      y: top + 170,
    });
  });

  const points: PathPoint[] = [
    { x: base + 34, y: PATH_TOP },
    ...anchorPoints,
    { x: base + 44, y: height - PATH_BOTTOM },
  ];

  const signature = [width, height, ...points.flatMap(({ x, y }) => [x, y])]
    .map((value) => value.toFixed(1))
    .join(":");

  return { width, height, anchorPoints, points, signature };
}

function createPathGeometry(layout: PathLayout): PathGeometry | null {
  const { anchorPoints, height, points, width } = layout;

  const d = catmullRomPath(points);
  const probe = document.createElementNS("http://www.w3.org/2000/svg", "path");
  probe.setAttribute("d", d);
  const total = probe.getTotalLength();

  if (!total || Number.isNaN(total)) {
    return null;
  }

  const sampleCount = 480;
  const samples: PathPoint[] = [];
  for (let index = 0; index <= sampleCount; index += 1) {
    const point = probe.getPointAtLength((index / sampleCount) * total);
    samples.push({ x: point.x, y: point.y });
  }

  const anchors: PathAnchor[] = anchorPoints.map((anchor) => {
    let bestIndex = 0;
    let bestDistance = Number.POSITIVE_INFINITY;

    for (let index = 0; index <= sampleCount; index += 1) {
      const sample = samples[index];
      const distance = Math.hypot(sample.x - anchor.x, sample.y - anchor.y);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    }

    return { x: anchor.x, y: anchor.y, frac: bestIndex / sampleCount };
  });

  const sampledX = samples.map((sample) => sample.x);
  const laneStart = Math.max(
    0,
    Math.floor(Math.min(...sampledX) - PATH_LANE_PADDING),
  );
  const laneEnd = Math.min(
    width,
    Math.ceil(Math.max(...sampledX) + PATH_LANE_PADDING),
  );

  function pointAt(progress: number) {
    const clamped = Math.min(1, Math.max(0, progress));
    const point = probe.getPointAtLength(clamped * total);
    return { x: point.x, y: point.y };
  }

  // Inverse lookup: the path fraction whose point sits at a given page y.
  // Path y is monotonically increasing, so a binary search over the samples
  // is enough. This lets the traveler track the viewport midpoint exactly.
  const sampleYs = samples.map((sample) => sample.y);

  function fracAtY(y: number) {
    if (y <= sampleYs[0]) {
      return 0;
    }

    if (y >= sampleYs[sampleCount]) {
      return 1;
    }

    let low = 0;
    let high = sampleCount;

    while (low < high) {
      const mid = (low + high) >> 1;

      if (sampleYs[mid] < y) {
        low = mid + 1;
      } else {
        high = mid;
      }
    }

    const upper = sampleYs[low];
    const lower = sampleYs[low - 1];
    const t = upper === lower ? 0 : (y - lower) / (upper - lower);
    return (low - 1 + t) / sampleCount;
  }

  return {
    width,
    height,
    laneStart,
    laneWidth: Math.max(1, laneEnd - laneStart),
    d,
    total,
    anchors,
    pointAt,
    fracAtY,
  };
}

function PathNode({
  anchor,
  progress,
}: Readonly<{
  anchor: PathAnchor;
  progress: MotionValue<number>;
}>) {
  const raw = useTransform(
    progress,
    [anchor.frac - 0.012, anchor.frac + 0.004],
    [0, 1],
  );
  const pop = useSpring(raw, { stiffness: 460, damping: 21, mass: 0.6 });
  const ringOpacity = useTransform(raw, [0, 1], [0.4, 1]);

  return (
    <svg
      className="scroll-path-node"
      width="32"
      height="32"
      viewBox="-16 -16 32 32"
      style={{ left: anchor.x, top: anchor.y }}
    >
      <motion.circle
        className="scroll-path-node-ring"
        r={9}
        style={{ opacity: ringOpacity }}
      />
      <motion.circle
        className="scroll-path-node-dot"
        r={3.6}
        style={{ scale: pop, opacity: raw }}
      />
    </svg>
  );
}

function ScrollPathSegment({
  geometry,
  lit = false,
  segment,
}: Readonly<{
  geometry: PathGeometry;
  lit?: boolean;
  segment: PathSegment;
}>) {
  const clipId = useId().replaceAll(":", "");
  const renderHeight = segment.renderEnd - segment.renderStart;

  return (
    <svg
      className="scroll-path-svg scroll-path-segment"
      data-first={segment.start === 0 || undefined}
      width={geometry.laneWidth}
      height={renderHeight}
      viewBox={`${geometry.laneStart} ${segment.renderStart} ${geometry.laneWidth} ${renderHeight}`}
      style={{ left: lit ? 0 : geometry.laneStart, top: segment.renderStart }}
    >
      <defs>
        <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
          <rect
            x={geometry.laneStart}
            y={segment.start}
            width={geometry.laneWidth}
            height={segment.end - segment.start}
          />
        </clipPath>
      </defs>
      <g className={lit ? "scroll-path-progress-effect" : undefined}>
        <g clipPath={`url(#${clipId})`}>
          <path
            className={lit ? "scroll-path-progress" : "scroll-path-track"}
            d={geometry.d}
          />
        </g>
      </g>
    </svg>
  );
}

const travelerTransform = (x: number, y: number) =>
  `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
const travelerOpacity = (y: number) => Math.min(1, y / PATH_FADE);
const liftTransform = (y: number) => `translate3d(0, ${y.toFixed(2)}px, 0)`;

/** The scroll over which the viewport's middle runs down the path. */
const pathScrollRange: ScrollRange = ({ top, bottom }, viewport) => [
  top + PATH_TOP - viewport / 2,
  bottom - PATH_BOTTOM - viewport / 2,
];

const nodeRange: ScrollRange = ({ top, bottom }, viewport) => [
  top - viewport / 2,
  bottom - viewport / 2,
];

/**
 * Keyframes for the traveler and the lit trail, run by globals.css on the
 * page's scroll timeline.
 *
 * The browser then moves every part, sideways motion included, in the same
 * step as the page. Splitting any part off to a script lets it fall behind on
 * a busy frame, and the traveler visibly leaves its line.
 *
 * The trail is fully drawn inside a clipping box. The box slides down to the
 * traveler while its content slides up by as much, so the line stays put and
 * only its lower edge moves; nothing is repainted.
 */
function pathKeyframes(geometry: PathGeometry) {
  const first = PATH_TOP;
  const last = geometry.height - PATH_BOTTOM;
  const steps = Math.max(1, Math.ceil((last - first) / PATH_KEYFRAME_STEP));
  const travel = Array.from({ length: steps + 1 }, (_, index) => {
    const y = first + ((last - first) * index) / steps;
    const { x } = geometry.pointAt(geometry.fracAtY(y));
    return `${((index / steps) * 100).toFixed(4)}%{opacity:${travelerOpacity(y).toFixed(3)};transform:${travelerTransform(x, y)}}`;
  });
  const slide = (name: string, from: number, to: number) =>
    `@keyframes ${name}{from{transform:${liftTransform(from)}}to{transform:${liftTransform(to)}}}`;

  return [
    `@keyframes scroll-path-travel{${travel.join("")}}`,
    slide("scroll-path-reveal", first - geometry.height, last - geometry.height),
    slide("scroll-path-counter", geometry.height - first, geometry.height - last),
  ].join("");
}

type PathParts = Readonly<{
  lit: HTMLElement;
  litContent: HTMLElement;
  traveler: HTMLElement;
}>;

/** Browsers without scroll timelines: one script moves every part, in one go. */
function drivePath(parts: PathParts, geometry: PathGeometry, start: MotionValue<number>) {
  const { lit, litContent, traveler } = parts;
  let frame = 0;
  let scrollY = window.scrollY;
  let lastY: number | undefined;

  const place = () => {
    frame = 0;
    const middle = PATH_TOP + scrollY - start.get();
    const y = Math.min(geometry.height - PATH_BOTTOM, Math.max(PATH_TOP, middle));
    if (y === lastY) return;
    lastY = y;
    const { x } = geometry.pointAt(geometry.fracAtY(y));
    traveler.style.transform = travelerTransform(x, y);
    traveler.style.opacity = String(travelerOpacity(y));
    lit.style.transform = liftTransform(y - geometry.height);
    litContent.style.transform = liftTransform(geometry.height - y);
  };
  const request = () => {
    scrollY = window.scrollY;
    frame ||= window.requestAnimationFrame(place);
  };

  place();
  const stop = start.on("change", request);
  window.addEventListener("scroll", request, { passive: true });
  return () => {
    stop();
    window.cancelAnimationFrame(frame);
    window.removeEventListener("scroll", request);
  };
}

function ScrollPathScene({
  geometry,
  layer,
  start,
}: Readonly<{
  geometry: PathGeometry;
  layer: RefObject<HTMLDivElement | null>;
  start: MotionValue<number>;
}>) {
  // Mount the scroll subscription and springs only when the animated path
  // is actually rendered. Narrow screens and still paths need neither.
  const scrollYProgress = useRangeProgress(layer, nodeRange);
  const progress = useTransform(scrollYProgress, (value) =>
    geometry.fracAtY(Math.min(1, Math.max(0, value)) * geometry.height),
  );
  const velocity = useVelocity(
    useSpring(progress, { stiffness: 90, damping: 26, mass: 0.4 }),
  );
  const stretch = useSpring(
    useTransform(velocity, [-0.9, 0, 0.9], [1.5, 1, 1.5]),
    { stiffness: 320, damping: 28 },
  );
  const lit = useRef<HTMLDivElement>(null);
  const litContent = useRef<HTMLDivElement>(null);
  const traveler = useRef<HTMLDivElement>(null);
  const segments = useMemo(() => createPathSegments(geometry), [geometry]);
  const native = useScrollTimelineSupport();
  const keyframes = useMemo(
    () => (native ? pathKeyframes(geometry) : ""),
    [geometry, native],
  );
  useEffect(() => {
    if (native) return undefined;
    if (!lit.current || !litContent.current || !traveler.current) {
      return undefined;
    }
    return drivePath(
      {
        lit: lit.current,
        litContent: litContent.current,
        traveler: traveler.current,
      },
      geometry,
      start,
    );
  }, [geometry, native, start]);

  const height = { height: geometry.height };
  // Recreate CSS timeline animations with the new keyframes on reflow.
  // Keep the parent spring and its scroll subscription alive across resizes.
  return (
    <Fragment key={keyframes}>
      <style>{keyframes}</style>
      {segments.map((segment) => (
        <ScrollPathSegment key={segment.start} geometry={geometry} segment={segment} />
      ))}
      {/* Both moving layers only span the lane already painted by the SVGs. */}
      <div
        ref={lit}
        className="scroll-path-lit"
        style={{ ...height, left: geometry.laneStart, right: "auto", width: geometry.laneWidth }}
      >
        <div ref={litContent} className="scroll-path-lit-content" style={height}>
          {segments.map((segment) => (
            <ScrollPathSegment
              key={segment.start}
              geometry={geometry}
              lit
              segment={segment}
            />
          ))}
        </div>
      </div>
      {geometry.anchors.map((anchor) => (
        <PathNode
          key={`${anchor.x}-${anchor.y}`}
          anchor={anchor}
          progress={progress}
        />
      ))}
      <div ref={traveler} className="scroll-path-traveler">
        <svg width="48" height="48" viewBox="-24 -24 48 48">
          <motion.circle
            className="scroll-path-traveler-halo"
            r={11}
            style={{ scale: stretch }}
          />
          <circle className="scroll-path-traveler-mid" r={6} />
          <circle className="scroll-path-traveler-core" r={3.2} />
        </svg>
      </div>
    </Fragment>
  );
}

function StaticScrollPathScene({ geometry }: Readonly<{ geometry: PathGeometry }>) {
  const segments = useMemo(() => createPathSegments(geometry), [geometry]);

  return (
    <>
      {segments.map((segment) => (
        <ScrollPathSegment key={segment.start} geometry={geometry} segment={segment} />
      ))}
      {geometry.anchors.map((anchor) => (
        <svg
          key={`${anchor.x}-${anchor.y}`}
          className="scroll-path-node"
          width="32"
          height="32"
          viewBox="-16 -16 32 32"
          style={{ left: anchor.x, top: anchor.y }}
        >
          <circle className="scroll-path-node-ring" r={9} />
          <circle className="scroll-path-node-dot" r={3.6} />
        </svg>
      ))}
    </>
  );
}

export function ScrollPath() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const start = useMotionValue(0);
  const layoutSignatureRef = useRef("");
  const shouldReduceMotion = usePrefersReducedMotion();
  const isWide = useSyncExternalStore(
    subscribeToWide,
    getWideSnapshot,
    getWideServerSnapshot,
  );
  const [geometry, setGeometry] = useState<PathGeometry | null>(null);

  useEffect(() => {
    if (!isWide) {
      layoutSignatureRef.current = "";
      return undefined;
    }

    const parent = wrapperRef.current?.parentElement;

    if (!parent) {
      return undefined;
    }

    let frame = 0;

    function run() {
      frame = 0;
      const layer = wrapperRef.current;
      if (!layer) return;
      const layout = measurePathLayout(parent as HTMLElement);

      if (!layout) {
        layoutSignatureRef.current = "";
        setGeometry(null);
        return;
      }

      // Publish the range before mounting the animation. Otherwise the first
      // narrow-to-wide resize can start the timeline at the document origin.
      const rect = layer.getBoundingClientRect();
      const [from, to] = pathScrollRange(
        { top: rect.top + window.scrollY, bottom: rect.bottom + window.scrollY },
        document.documentElement.clientHeight,
      );
      // The script fallback needs the fractional offset even when a resize
      // moves the path without changing its shape.
      start.set(from);
      layer.style.setProperty("--scroll-from", `${from.toFixed(2)}px`);
      layer.style.setProperty("--scroll-to", `${to.toFixed(2)}px`);

      if (layout.signature === layoutSignatureRef.current) {
        return;
      }

      const nextGeometry = createPathGeometry(layout);
      layoutSignatureRef.current = nextGeometry ? layout.signature : "";
      setGeometry(nextGeometry);
    }

    const schedule = () => {
      frame ||= window.requestAnimationFrame(run);
    };
    schedule();
    const observer = new ResizeObserver(schedule);
    observer.observe(parent);
    observer.observe(document.body);
    window.addEventListener("resize", schedule);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, [isWide, start]);

  if (!isWide || !geometry) {
    return (
      <div ref={wrapperRef} className="scroll-path-layer" aria-hidden="true" />
    );
  }

  if (shouldReduceMotion) {
    return (
      <div ref={wrapperRef} className="scroll-path-layer" aria-hidden="true">
        <StaticScrollPathScene geometry={geometry} />
      </div>
    );
  }

  return (
    <div ref={wrapperRef} className="scroll-path-layer" aria-hidden="true">
      <ScrollPathScene geometry={geometry} layer={wrapperRef} start={start} />
    </div>
  );
}
