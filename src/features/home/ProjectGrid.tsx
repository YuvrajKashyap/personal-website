"use client";

import { AnimatePresence, motion, useIsPresent } from "motion/react";
import {
  memo,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent,
  type Ref,
} from "react";

import { SECTION_REVEAL_MARGIN } from "@/components/motion/SectionRevealContext";
import { usePhoneVisuals } from "@/lib/motion/phone-visuals";
import { usePrefersReducedMotion } from "@/lib/motion/use-prefers-reduced-motion";
import { armEntranceRows } from "@/lib/motion/entrance-rows";
import { createPreviewMotion } from "@/features/home/project-preview-motion";
import type { ProjectTileData } from "@/features/home/project-tile-data";
import { gravitationalEase } from "@/lib/motion/presets";

type ProjectGridProps = Readonly<{
  projects: readonly ProjectTileData[];
}>;

// Browsers keep these files for a day. Change this when a preview is replaced
// under the same name, or returning visitors keep seeing the old one.
const PREVIEW_VERSION = "2026-12-25";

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

// The section starts the deal as its heading enters. On desktop a jump
// can finish the cascade early and keep it dealt on return from Contact.
function useProjectEntrance(reduced: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const phone = usePhoneVisuals();
  useEffect(() => {
    const grid = ref.current;
    const chapter = grid?.closest("[data-section-reveal-active]");
    if (reduced || !grid || !chapter) return;

    if (phone) {
      // The chapter's active flag drives the full phone stagger from either
      // direction. A search only bypasses delays for the current visit.
      grid.querySelectorAll("[data-skip-entrance]").forEach((tile) => {
        tile.removeAttribute("data-skip-entrance");
      });
      const reset = new IntersectionObserver((entries) => {
        if (!entries[entries.length - 1].isIntersecting) grid.removeAttribute("data-filtered");
      }, { rootMargin: SECTION_REVEAL_MARGIN });
      reset.observe(chapter);
      return () => {
        reset.disconnect();
        grid.removeAttribute("data-filtered");
      };
    }

    let resetAt = -Infinity;
    let settleAt = Infinity;
    let position: "above" | "heading" | "rows" = "above";
    const update = (y: number) => {
      if (y <= resetAt) {
        if (position === "above") return;
        position = "above";
        grid.removeAttribute("data-dealt");
        grid.removeAttribute("data-filtered");
        // Filtering may have replaced tiles without changing the height.
        // Request fresh positions after layout, outside this scroll handler.
        observer.unobserve(grid);
        observer.observe(grid);
      } else if (y >= settleAt && position !== "rows") {
        position = "rows";
        grid.setAttribute("data-dealt", "");
      } else if (position === "above") {
        position = "heading";
      }
    };
    const onScroll = () => update(window.scrollY);
    const measure = () => {
      const y = window.scrollY;
      const viewport = document.documentElement.clientHeight;
      resetAt = chapter.getBoundingClientRect().top + y - viewport;
      settleAt = grid.getBoundingClientRect().top + y - viewport / 2;
      if (position === "above" && y <= resetAt) {
        const tiles = Array.from(grid.querySelectorAll<HTMLElement>(":scope > div:not([data-exiting])"));
        armEntranceRows(tiles, viewport / 2);
      }
      update(y);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    observer.observe(chapter);
    observer.observe(grid);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll);
      grid.removeAttribute("data-dealt");
      grid.removeAttribute("data-filtered");
    };
  }, [phone, reduced]);
  return ref;
}

/**
 * Keep disclosures and hover springs inside the card. Typing in the search
 * field doesn't need to render every unchanged preview.
 */
const ProjectTileBody = memo(function ProjectTileBody({
  project,
  finePointer,
  shouldReduceMotion,
}: Readonly<{ project: ProjectTileData; finePointer: boolean; shouldReduceMotion: boolean }>) {
  const coverSrc =
    project.archiveCover ?? `/media/project-previews/${project.slug}.webp?v=${PREVIEW_VERSION}`;
  const preview = useRef<ReturnType<typeof createPreviewMotion>>(undefined);
  const [expanded, setExpanded] = useState(false);
  const descriptionId = `project-description-${project.slug}`;
  const hoverStartedAtRef = useRef<number | null>(null);
  const hoverQualifiedRef = useRef(false);
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasTrackedEngagedHoverRef = useRef(false);

  useEffect(() => {
    return () => {
      preview.current?.destroy();
      preview.current = undefined;
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
      hoverQualifiedRef.current = false;
      hoverStartedAtRef.current = null;
    };
  }, [finePointer, shouldReduceMotion]);

  function onPointerEnter(event: PointerEvent<HTMLElement>) {
    if (!finePointer) {
      return;
    }

    preview.current ??= createPreviewMotion(event.currentTarget);
    preview.current?.enter(event.pageX, event.pageY);

    hoverStartedAtRef.current = performance.now();
    hoverQualifiedRef.current = false;
    hoverTimerRef.current = setTimeout(() => {
      hoverQualifiedRef.current = true;
    }, PROJECT_HOVER_QUALIFICATION_MS);
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    preview.current?.move(event.clientX, event.clientY);
  }

  function onPointerLeave() {
    preview.current?.leave();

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
      <div className="project-tile-inner" onPointerMove={finePointer && !shouldReduceMotion ? onPointerMove : undefined}>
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
            <span className="project-tile-preview" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={coverSrc} alt="" loading="lazy" decoding="async" />
              <span className="project-tile-preview-scrim" />
            </span>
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
            <span className="project-tile-glare" aria-hidden="true" />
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
});

function ProjectTile({
  project,
  index,
  order,
  finePointer,
  shouldReduceMotion,
  ref,
}: Readonly<{
  project: ProjectTileData;
  index: number;
  order: readonly ProjectTileData[];
  finePointer: boolean;
  shouldReduceMotion: boolean;
  ref?: Ref<HTMLDivElement>;
}>) {
  const present = useIsPresent();
  return (
    <motion.div
      ref={ref}
      data-exiting={present ? undefined : ""}
      layout={shouldReduceMotion ? false : "position"}
      layoutDependency={order}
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
      style={{ transformOrigin: "50% 100%" }}
    >
      {/* Filtering owns the outer transform. The entrance never moves that box. */}
      <div
        className="project-entrance"
        style={{ "--card-delay": `${40 + index * 50}ms` } as CSSProperties}
      >
        <ProjectTileBody project={project} finePointer={finePointer} shouldReduceMotion={shouldReduceMotion} />
      </div>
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
  const finePointer = useFinePointer();
  const grid = useProjectEntrance(shouldReduceMotion);
  const searchInput = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  function changeQuery(value: string) {
    // Clearing can be the first interaction after scrolling back to a filter.
    // Restored cards should enter together, even if the deal has rearmed.
    grid.current?.setAttribute("data-filtered", "");
    setQuery(value);
  }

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
          onChange={(event) => changeQuery(event.target.value)}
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
                changeQuery("");
                searchInput.current?.focus();
              }}
              aria-label="Clear search"
            >
              ×
            </button>
          </>
        ) : null}
      </div>

      <div
        ref={grid}
        className="project-grid"
        style={{ "--deal-ease": `cubic-bezier(${gravitationalEase.join(",")})` } as CSSProperties}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {filtered.map((project, index) => (
            <ProjectTile
              key={project.id}
              project={project}
              index={index}
              order={filtered}
              finePointer={finePointer}
              shouldReduceMotion={shouldReduceMotion}
            />
          ))}
        </AnimatePresence>
      </div>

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
