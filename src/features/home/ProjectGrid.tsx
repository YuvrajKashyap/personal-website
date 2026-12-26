"use client";

import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";
import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent,
} from "react";

import { usePrefersReducedMotion } from "@/lib/motion/use-prefers-reduced-motion";
import type { ProjectTileData } from "@/features/home/project-tile-data";
import { useSectionReveal } from "@/components/motion/SectionRevealContext";
import { gravitationalEase } from "@/lib/motion/presets";

type ProjectGridProps = Readonly<{
  projects: readonly ProjectTileData[];
}>;

// Browsers keep these files for a day. Change this when a preview is replaced
// under the same name, or returning visitors keep seeing the old one.
const PREVIEW_VERSION = "2026-12-25";

const TILT_SPRING = { stiffness: 240, damping: 20, mass: 0.55 };

const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
const PROJECT_HOVER_QUALIFICATION_MS = 800;
const PROJECT_HOVER_MINIMUM_MS = 1_200;

function subscribeToFinePointer(callback: () => void) {
  const mediaQuery = window.matchMedia(FINE_POINTER_QUERY);
  mediaQuery.addEventListener("change", callback);
  return () => mediaQuery.removeEventListener("change", callback);
}

function getFinePointerSnapshot() {
  return window.matchMedia(FINE_POINTER_QUERY).matches;
}

function getFinePointerServerSnapshot() {
  return true;
}

function useFinePointer() {
  return useSyncExternalStore(
    subscribeToFinePointer,
    getFinePointerSnapshot,
    getFinePointerServerSnapshot,
  );
}

const gridVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.05, delayChildren: 0.04 },
  },
};

// Deal-in: each card is stacked flat and tipped away, then unfolds upright from
// its bottom edge as it settles — a physical "dealt from the deck" cascade.
const cardVariants = {
  hidden: {
    opacity: 0,
    y: 88,
    rotateX: -38,
    scale: 0.9,
  },
  visible: {
    opacity: 1,
    y: 0,
    rotateX: 0,
    scale: 1,
    transition: {
      duration: 0.85,
      ease: gravitationalEase,
      opacity: { duration: 0.5, ease: gravitationalEase },
    },
  },
};

/**
 * The tile's interactive body. It owns every piece of state that changes after
 * mount (pointer kind, hover springs) so that re-renders stay here and
 * never reach the `layout` wrapper in `ProjectTile`. Each wrapper re-render
 * makes motion snapshot layout, which forces a full page layout.
 */
function ProjectTileBody({
  project,
}: Readonly<{ project: ProjectTileData }>) {
  const coverSrc =
    project.archiveCover ?? `/media/project-previews/${project.slug}.webp?v=${PREVIEW_VERSION}`;
  const shouldReduceMotion = usePrefersReducedMotion();
  const finePointer = useFinePointer();
  const [expanded, setExpanded] = useState(false);
  const descriptionId = `project-description-${project.slug}`;
  const hoverStartedAtRef = useRef<number | null>(null);
  const hoverQualifiedRef = useRef(false);
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasTrackedEngagedHoverRef = useRef(false);
  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.5);
  const rotateX = useSpring(
    useTransform(pointerY, [0, 1], [6, -6]),
    TILT_SPRING,
  );
  const rotateY = useSpring(
    useTransform(pointerX, [0, 1], [-7, 7]),
    TILT_SPRING,
  );
  const glareX = useTransform(pointerX, (value) => `${value * 100}%`);
  const glareY = useTransform(pointerY, (value) => `${value * 100}%`);
  const glare = useMotionTemplate`radial-gradient(340px circle at ${glareX} ${glareY}, rgb(255 244 214 / 0.16), transparent 60%)`;

  // Preview bloom: the screenshot irises open from the exact point the cursor
  // entered, then drifts against the tilt for depth and settles its zoom.
  const hover = useSpring(0, { stiffness: 150, damping: 25 });
  const entryX = useMotionValue(50);
  const entryY = useMotionValue(50);
  // 175% guarantees the circle clears the far corner from any entry point,
  // even while the spring is still settling toward its target.
  const bloomRadius = useTransform(hover, [0, 1], [0, 175]);
  const previewClip = useMotionTemplate`circle(${bloomRadius}% at ${entryX}% ${entryY}%)`;
  const previewShiftX = useSpring(
    useTransform(pointerX, [0, 1], [9, -9]),
    TILT_SPRING,
  );
  const previewShiftY = useSpring(
    useTransform(pointerY, [0, 1], [9, -9]),
    TILT_SPRING,
  );
  const previewScale = useTransform(hover, [0, 1], [1.18, 1.06]);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  function onPointerEnter(event: PointerEvent<HTMLElement>) {
    if (!finePointer) {
      return;
    }

    const bounds = event.currentTarget.getBoundingClientRect();
    entryX.set(((event.clientX - bounds.left) / bounds.width) * 100);
    entryY.set(((event.clientY - bounds.top) / bounds.height) * 100);
    hover.set(1);

    hoverStartedAtRef.current = performance.now();
    hoverQualifiedRef.current = false;
    hoverTimerRef.current = setTimeout(() => {
      hoverQualifiedRef.current = true;
    }, PROJECT_HOVER_QUALIFICATION_MS);
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - bounds.left) / bounds.width);
    pointerY.set((event.clientY - bounds.top) / bounds.height);
  }

  function onPointerLeave() {
    pointerX.set(0.5);
    pointerY.set(0.5);

    if (finePointer) {
      hover.set(0);
    }

    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }

    const hoverStartedAt = hoverStartedAtRef.current;
    const dwellMs = hoverStartedAt ? performance.now() - hoverStartedAt : 0;

    if (
      hoverQualifiedRef.current &&
      dwellMs >= PROJECT_HOVER_MINIMUM_MS &&
      !hasTrackedEngagedHoverRef.current
    ) {
      hasTrackedEngagedHoverRef.current = true;
      window.dispatchEvent(
        new CustomEvent("portfolio-project-engaged-hover", {
          detail: {
            dwell_ms: dwellMs,
            project_slug: project.slug,
          },
        }),
      );
    }

    hoverStartedAtRef.current = null;
    hoverQualifiedRef.current = false;
  }

  const { archiveLink } = project;

  const tileContent = (
    <>
      <div className="project-tile-inner" onPointerMove={shouldReduceMotion ? undefined : onPointerMove}>
        <div className="project-tile-thumb" data-category={project.category}>
          {/* At rest the card shows its own cover. The full-card preview below
              takes over on hover. It is the same file, so it costs no extra
              request. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="project-tile-cover"
            src={coverSrc}
            alt=""
            loading="lazy"
            decoding="async"
            aria-hidden="true"
          />
          {/* Touch has no hover: the cover above is the whole picture. */}
          {finePointer ? (
            <motion.span
              className="project-tile-preview"
              style={
                shouldReduceMotion
                  ? { clipPath: "none" }
                  : { clipPath: previewClip }
              }
              aria-hidden="true"
            >
              <motion.img
                src={coverSrc}
                alt=""
                loading="lazy"
                decoding="async"
                style={
                  shouldReduceMotion
                    ? undefined
                    : {
                        x: previewShiftX,
                        y: previewShiftY,
                        scale: previewScale,
                        rotateX,
                        rotateY,
                        transformPerspective: 900,
                      }
                }
              />
              <span className="project-tile-preview-scrim" />
            </motion.span>
          ) : null}
          <span className="project-tile-corner is-tl" aria-hidden="true" />
          <span className="project-tile-corner is-tr" aria-hidden="true" />
          <span className="project-tile-corner is-bl" aria-hidden="true" />
          <span className="project-tile-corner is-br" aria-hidden="true" />
          <div className="project-tile-thumb-copy">
            <strong>{project.title}</strong>
            <p aria-hidden="true" className="project-tile-summary">{project.description}</p>
            {project.stack.length > 0 ? (
              <ul className="project-tile-stack" aria-label="Tech stack">
                {project.stack.slice(0, 3).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </div>
          <span className="project-tile-scan" aria-hidden="true" />
          {shouldReduceMotion ? null : (
            <motion.span
              className="project-tile-glare"
              style={{ background: glare }}
              aria-hidden="true"
            />
          )}
          {archiveLink && <span className="project-tile-open" aria-hidden="true"><span>↗</span></span>}
        </div>
      </div>
      <div className="project-tile-extension">
        <div>
          <div className="project-tile-extension-body">
            <p id={descriptionId}>{project.description}</p>
            {archiveLink ? (
              <span className="project-tile-extension-foot" aria-hidden="true">
                <span>{archiveLink.type === "repo" ? "Open on GitHub" : "Visit the live site"}</span>
                <span className="project-tile-extension-arrow">↗</span>
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );

  const card = archiveLink ? (
    <a
      href={archiveLink.href}
      className="project-tile focus-ring"
      target="_blank"
      rel="noreferrer"
      aria-label={`Open ${project.title} on ${archiveLink.type === "repo" ? "GitHub" : "the live site"}`}
      aria-describedby={descriptionId}
    >
      {tileContent}
    </a>
  ) : (
    <article className="project-tile">
      {tileContent}
    </article>
  );

  return (
    <div
      className="project-card"
      data-expanded={expanded || undefined}
      onPointerEnter={shouldReduceMotion ? undefined : onPointerEnter}
      onPointerLeave={shouldReduceMotion ? undefined : onPointerLeave}
    >
      {card}
      <button
        type="button"
        className="project-card-toggle focus-ring"
        aria-label={`${expanded ? "Collapse" : "Expand"} ${project.title} description`}
        aria-expanded={expanded}
        aria-controls={descriptionId}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? "Less" : "More"}
      </button>
    </div>
  );
}

function ProjectTile({ project }: Readonly<{ project: ProjectTileData }>) {
  const shouldReduceMotion = usePrefersReducedMotion();

  return (
    <motion.div
      layout={shouldReduceMotion ? false : "position"}
      animate={shouldReduceMotion ? {
        opacity: 1, y: 0, rotateX: 0, scale: 1, transition: { duration: 0 },
      } : undefined}
      variants={shouldReduceMotion ? undefined : cardVariants}
      exit={
        shouldReduceMotion
          ? { opacity: 0, transition: { duration: 0.15 } }
          : {
              opacity: 0,
              scale: 0.9,
              y: 16,
              transition: { duration: 0.3, ease: gravitationalEase },
            }
      }
      style={
        shouldReduceMotion
          ? undefined
          : { transformOrigin: "50% 100%", transformPerspective: 1100 }
      }
    >
      <ProjectTileBody project={project} />
    </motion.div>
  );
}

function buildHaystack(project: ProjectTileData) {
  return [
    project.title,
    project.description,
    project.eyebrow ?? "",
    project.slug,
    ...project.tags,
    ...project.stack,
  ]
    .join(" ")
    .toLowerCase();
}

export function ProjectGrid({ projects }: ProjectGridProps) {
  const shouldReduceMotion = usePrefersReducedMotion();
  const section = useSectionReveal();
  const sectionDriven = section !== null;
  const searchInput = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  const haystacks = useMemo(
    () =>
      new Map(projects.map((project) => [project.id, buildHaystack(project)])),
    [projects],
  );

  const filtered = useMemo(() => {
    const trimmed = deferredQuery.trim().toLowerCase();

    if (!trimmed) {
      return projects;
    }

    const terms = trimmed.split(/\s+/);
    return projects.filter((project) => {
      const haystack = haystacks.get(project.id) ?? "";
      return terms.every((term) => haystack.includes(term));
    });
  }, [projects, deferredQuery, haystacks]);

  return (
    <>
      <div className="project-search" role="search">
        <svg
          className="project-search-icon"
          viewBox="0 0 24 24"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="M15.5 15.5 20 20" />
        </svg>
        <input
          ref={searchInput}
          type="text"
          className="project-search-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="search projects…"
          aria-label="Search projects"
          spellCheck={false}
          autoComplete="off"
        />
        {query ? (
          <>
            <span className="project-search-count" aria-live="polite">
              {filtered.length}/{projects.length}
            </span>
            <button
              type="button"
              className="project-search-clear"
              onClick={() => {
                setQuery("");
                searchInput.current?.focus();
              }}
              aria-label="Clear search"
            >
              ×
            </button>
          </>
        ) : null}
      </div>

      <motion.div
        // The server cannot know the motion preference, so it renders the entrance
        // pose. Reduced-motion visitors get a remount straight to rest.
        key={shouldReduceMotion ? "still" : "animated"}
        className="project-grid"
        initial={shouldReduceMotion ? false : "hidden"}
        animate={sectionDriven ? (section ? "visible" : "hidden") : undefined}
        whileInView={sectionDriven ? undefined : "visible"}
        viewport={sectionDriven ? undefined : { amount: 0.12, once: false }}
        variants={shouldReduceMotion ? undefined : gridVariants}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {filtered.map((project) => (
            <ProjectTile key={project.id} project={project} />
          ))}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {filtered.length === 0 ? (
          <motion.p
            className="project-search-empty"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: gravitationalEase }}
          >
            no project matches &ldquo;{deferredQuery.trim()}&rdquo; yet. try a
            stack, a keyword, or clear the search.
          </motion.p>
        ) : null}
      </AnimatePresence>
    </>
  );
}
