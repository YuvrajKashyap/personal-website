"use client";

import { useEffect, useRef } from "react";

import { peekBake, requestBake, takeBake } from "@/components/effects/bake-client";
import type { BakeJob, RingsJob, SpriteJob, WorldJob } from "@/components/effects/bake-jobs";
import { pixelWorker } from "@/components/effects/pixel-worker-client";
import type { WorldKind } from "@/components/effects/celestial-scene";
import { putPixels, type CosmosTheme } from "@/components/effects/cosmos-scene";

type CelestialKind =
  | "planet"
  | "moon"
  | "ice"
  | "ember"
  | "jade"
  | "galaxy"
  | "comet";

type StaticKind = "galaxy" | "comet";

type CelestialBodyProps = Readonly<{
  kind: CelestialKind;
}>;

/** Canvas resolution, the world's radius within it, and seconds per turn. */
const WORLD_SPEC: Record<
  Exclude<CelestialKind, StaticKind>,
  Readonly<{ world: WorldKind; size: number; radius: number; period: number }>
> = {
  planet: { world: "giant", size: 380, radius: 0.4737, period: 84 },
  moon: { world: "moon", size: 220, radius: 0.47, period: 120 },
  ice: { world: "ice", size: 260, radius: 0.47, period: 104 },
  ember: { world: "ember", size: 220, radius: 0.47, period: 70 },
  jade: { world: "jade", size: 320, radius: 0.47, period: 92 },
};

const RING_SIZE = 720;
const GALAXY_SIZE = 640;
const FRAME_MS = 1000 / 30;
/** Phones redraw the worlds a little less often to keep scrolling light. */
const FRAME_MS_TOUCH = 1000 / 20;
// Keep only the recently used painter during a fling back across a chapter.
// The page stops requesting frames immediately, even during this grace time.
const WORLD_RELEASE_MS = 3000;

/** The glow is a wide blur, so a quarter of the layout size is plenty. */
const GLOW_SCALE = 0.25;

/**
 * Paints the blurred outline of `layers` into `target`, matching the
 * `drop-shadow()` set in globals.css. Returns false when it cannot, and the
 * CSS filter stays in charge.
 */
function paintGlow(
  host: HTMLElement,
  target: HTMLCanvasElement,
  layers: readonly (HTMLCanvasElement | null)[],
): boolean {
  const style = getComputedStyle(host);
  const blur = Number.parseFloat(style.getPropertyValue("--glow-size"));
  const color = style.getPropertyValue("--glow-color");
  const size = host.offsetWidth;
  const context = target.getContext("2d");
  if (!blur || !color || !size || !context || !("filter" in context)) return false;

  const margin = blur * 3;
  const pixels = Math.ceil((size + margin * 2) * GLOW_SCALE);
  const outline = document.createElement("canvas");
  outline.width = outline.height = pixels;
  const pen = outline.getContext("2d");
  if (!pen) return false;
  pen.scale(GLOW_SCALE, GLOW_SCALE);
  for (const layer of layers) {
    if (!layer) continue;
    pen.drawImage(
      layer,
      margin + layer.offsetLeft,
      margin + layer.offsetTop,
      layer.offsetWidth,
      layer.offsetHeight,
    );
  }

  target.width = target.height = pixels;
  target.style.inset = `${-margin}px`;
  target.style.width = target.style.height = `${pixels / GLOW_SCALE}px`;
  context.filter = `blur(${blur * GLOW_SCALE}px)`;
  context.drawImage(outline, 0, 0);
  context.filter = "none";
  context.globalCompositeOperation = "source-in";
  context.fillStyle = color;
  context.fillRect(0, 0, pixels, pixels);
  return true;
}

type CelestialScene = typeof import("@/components/effects/celestial-scene");

/**
 * Every landmark sits below the hero, and none draws before its bakes come
 * back from the worker, so the drawing code is fetched then instead of with
 * the first page load. Shared by all bodies; loaded once.
 */
let scene: CelestialScene | null = null;
let scenePromise: Promise<CelestialScene> | null = null;
function loadScene(): Promise<CelestialScene> {
  scenePromise ??= import("@/components/effects/celestial-scene").then((module) => {
    scene = module;
    return module;
  });
  return scenePromise;
}

function readTheme(): CosmosTheme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

/**
 * A landmark in the Home sky. Worlds are live: a lit sphere re-projected at
 * 30 frames a second while on screen, so their weather turns across the
 * face. Rings and the galaxy are painted once. Decorative only; off screen
 * nothing runs, and reduced-motion users get a single still frame.
 */
export function CelestialBody({ kind }: CelestialBodyProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLCanvasElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const body = bodyRef.current;
    if (!host || !body) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let world: ReturnType<CelestialScene["createWorld"]> = null;
    let visible = false;
    let frame = 0;
    let lastDraw = 0;
    let turn: number;
    let displayedTurn: number;
    let lastTime = 0;
    const mobile = window.matchMedia("(pointer: coarse), (max-width: 899px)").matches;
    // Match the CSS glow breakpoint even on wide touchscreens. A page
    // loaded on a phone can also become wide without remounting the sky.
    const wide = window.matchMedia("(min-width: 900px)");
    const frameMs = window.matchMedia("(pointer: coarse)").matches
      ? FRAME_MS_TOUCH
      : FRAME_MS;

    // The world's surface, sphere tables and rings, and the painted-once
    // galaxy and comet, are baked off the main thread (see bake-client);
    // drawing them is cheap once they exist.
    const spriteJob = (theme: CosmosTheme): SpriteJob | null =>
      kind === "galaxy" || kind === "comet"
        ? {
            type: "sprite",
            kind,
            theme,
            width: body.width,
            height: body.height,
          }
        : null;

    const jobsFor = (theme: CosmosTheme): BakeJob[] => {
      const sprite = spriteJob(theme);
      if (sprite) return [sprite];
      if (kind === "galaxy" || kind === "comet") return [];
      const spec = WORLD_SPEC[kind];
      const world: WorldJob = {
        type: "world",
        kind: spec.world,
        theme,
        size: spec.size,
        radius: spec.radius,
      };
      if (kind !== "planet") return [world];
      const ringRadius = spec.size * spec.radius;
      const ring = (half: "back" | "front"): RingsJob => ({
        type: "rings",
        theme,
        half,
        size: RING_SIZE,
        radius: ringRadius,
      });
      return [world, ring("back"), ring("front")];
    };

    let disposed = false;
    let startTimer: number | undefined;
    let started = false;
    // This world's handle in the pixel worker (0: none), whether a turn is
    // being painted there, and the turn waiting behind it (-1: none).
    let remoteWorld = 0;
    let worldInFlight = false;
    let queuedTurn = -1;
    let registerWorld: (() => number) | undefined;
    let releaseTimer: number | undefined;
    const cancelRelease = () => {
      window.clearTimeout(releaseTimer);
      releaseTimer = undefined;
    };
    const releaseWorkerWorld = () => {
      cancelRelease();
      pixelWorker.removeWorld(remoteWorld);
      remoteWorld = 0;
      worldInFlight = false;
      queuedTurn = -1;
    };
    // Set when a sprite cannot be baked off-thread (no OffscreenCanvas); the
    // body is then painted here, exactly as before the worker existed.
    let paintHere = false;
    const prefetch = (theme: CosmosTheme) =>
      Promise.all(jobsFor(theme).map((job) => requestBake(job))).catch(() => {
        paintHere = true;
      });

    const drawSprite = (theme: CosmosTheme, job: SpriteJob) => {
      const bitmap = paintHere ? undefined : peekBake(job);
      const context = bitmap ? body.getContext("2d") : null;
      if (bitmap && context) {
        context.clearRect(0, 0, body.width, body.height);
        context.drawImage(bitmap, 0, 0);
      } else if (kind === "galaxy") {
        scene?.paintGalaxy(body, theme);
      } else {
        scene?.paintComet(body, theme);
      }
    };

    let builtTheme: CosmosTheme | undefined;
    // Only the dark theme's worlds glow at desktop widths (globals.css).
    let glowWidth = 0;
    const drawGlow = () => {
      const glow = glowRef.current;
      if (!glow || !wide.matches || builtTheme !== "dark") return;
      glowWidth = host.offsetWidth;
      if (paintGlow(host, glow, [backRef.current, body, frontRef.current])) {
        host.dataset.glow = "painted";
      } else {
        delete host.dataset.glow;
      }
    };
    const build = () => {
      const theme = readTheme();
      if (!scene || builtTheme === theme) return;
      if (kind === "galaxy" || kind === "comet") {
        drawSprite(theme, spriteJob(theme) as SpriteJob);
      } else {
        const spec = WORLD_SPEC[kind];
        const [worldJob, backJob, frontJob] = jobsFor(theme) as [
          WorldJob,
          RingsJob?,
          RingsJob?,
        ];
        const bake = takeBake(worldJob);
        // Keep the current rotation across theme changes.
        turn ??= scene.INITIAL_WORLD_TURN;
        world = scene.createWorld(body, spec.world, theme, bake);
        world?.draw(turn);
        displayedTurn = turn;
        // Later turns are worked out in the pixel worker (see drawWorld).
        releaseWorkerWorld();
        registerWorld = () => pixelWorker.addWorld(spec.world, theme, bake);
        if (backJob && frontJob) {
          if (backRef.current) putPixels(backRef.current, takeBake(backJob));
          if (frontRef.current) putPixels(frontRef.current, takeBake(frontJob));
        }
      }
      builtTheme = theme;
      drawGlow();
      host.dataset.ready = "true";
    };

    /** Builds once the first-paint delay has passed and the bakes are in. */
    const buildWhenReady = () => {
      if (disposed || !started || (mobile && !visible)) return;
      if (!scene) {
        void loadScene().then(buildWhenReady);
        return;
      }
      const theme = readTheme();
      const jobs = jobsFor(theme);
      if (paintHere || jobs.every((job) => peekBake(job))) {
        build();
        wake();
        // Bake the other theme in the background so a switch is instant.
        if (!mobile) void prefetch(theme === "dark" ? "light" : "dark");
        return;
      }
      void prefetch(theme).then(buildWhenReady);
    };

    /**
     * Turns the world to `turn`. The pixel loop runs in the worker, which
     * hands back the finished pixels to copy onto the canvas, the same bytes
     * `world.draw` would have written. Without a worker it runs here.
     */
    const drawWorld = (next: number) => {
      // The first tick after waking has no elapsed time. Don't register
      // megabytes of textures for a fly-by that never advances the planet.
      if (next === displayedTurn && !worldInFlight) return;
      if (!remoteWorld && registerWorld && pixelWorker.alive()) remoteWorld = registerWorld();
      if (!remoteWorld || !pixelWorker.alive()) {
        world?.draw(next);
        displayedTurn = next;
        return;
      }
      // One turn in flight at a time; the newest waiting turn goes next.
      if (worldInFlight) {
        queuedTurn = next;
        return;
      }
      const handle = remoteWorld;
      worldInFlight = true;
      const sent = pixelWorker.paintWorld(handle, next, (pixels) => {
        if (disposed || handle !== remoteWorld) return;
        worldInFlight = false;
        if (!visible || document.hidden || reducedMotion.matches) {
          queuedTurn = -1;
          pixelWorker.recycleWorld(handle, pixels);
          return;
        }
        body
          .getContext("2d")
          ?.putImageData(new ImageData(pixels, body.width, body.height), 0, 0);
        displayedTurn = next;
        pixelWorker.recycleWorld(handle, pixels);
        if (queuedTurn >= 0) {
          const waiting = queuedTurn;
          queuedTurn = -1;
          drawWorld(waiting);
        }
      });
      if (!sent) {
        worldInFlight = false;
        world?.draw(next);
        displayedTurn = next;
      }
    };

    const tick = (time: number) => {
      frame = 0;
      if (!visible || document.hidden || reducedMotion.matches || !world) return;
      if (time - lastDraw >= frameMs) {
        const dt = lastTime === 0 ? 0 : Math.min(0.1, (time - lastTime) / 1000);
        lastTime = time;
        lastDraw = time;
        if (kind !== "galaxy" && kind !== "comet") turn += dt / WORLD_SPEC[kind].period;
        drawWorld(turn);
      }
      frame = window.requestAnimationFrame(tick);
    };

    const wake = () => {
      const active = visible && !document.hidden && !reducedMotion.matches;
      if (kind === "galaxy") {
        // The galaxy spins in CSS even though its bitmap is painted once.
        body.style.animationPlayState = active ? "" : "paused";
      }
      if (!active) {
        if (frame !== 0) window.cancelAnimationFrame(frame);
        frame = 0;
        queuedTurn = -1;
      } else if (frame === 0 && world) {
        lastTime = 0;
        frame = window.requestAnimationFrame(tick);
      }
    };

    // Keep offscreen worlds and alternate-theme textures out of phone startup.
    const start = () => {
      if (started || disposed) return;
      started = true;
      buildWhenReady();
    };
    if (!mobile) {
      void prefetch(readTheme());
      void loadScene();
      startTimer = window.setTimeout(start, 350);
    }

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        visible = entries.at(-1)?.isIntersecting ?? false;
        if (mobile) {
          cancelRelease();
          if (!visible) {
            queuedTurn = -1;
            if (document.hidden) releaseWorkerWorld();
            else if (remoteWorld) releaseTimer = window.setTimeout(releaseWorkerWorld, WORLD_RELEASE_MS);
          } else if (!started) start();
          else if (builtTheme !== readTheme()) buildWhenReady();
        }
        wake();
      },
      { rootMargin: "120px" },
    );
    const onVisibilityChange = () => {
      if (mobile && document.hidden) releaseWorkerWorld();
      wake();
    };
    const themeObserver = new MutationObserver(() => {
      // Before the first build, the pending one picks up the new theme.
      if (!started || host.dataset.ready !== "true") return;
      // A phone that has scrolled away picks up the new palette on return.
      if (mobile && !visible) releaseWorkerWorld();
      buildWhenReady();
    });

    const updateGlow = () => {
      if (wide.matches && host.offsetWidth !== glowWidth) drawGlow();
    };
    const resizeObserver = new ResizeObserver(updateGlow);

    wake();
    intersectionObserver.observe(host);
    resizeObserver.observe(host);
    wide.addEventListener("change", updateGlow);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    document.addEventListener("visibilitychange", onVisibilityChange);
    reducedMotion.addEventListener("change", wake);

    return () => {
      disposed = true;
      releaseWorkerWorld();
      window.clearTimeout(startTimer);
      if (frame !== 0) window.cancelAnimationFrame(frame);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      wide.removeEventListener("change", updateGlow);
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMotion.removeEventListener("change", wake);
      if (kind === "galaxy") body.style.animationPlayState = "";
    };
  }, [kind]);

  const bodySize =
    kind === "galaxy" || kind === "comet" ? GALAXY_SIZE : WORLD_SPEC[kind].size;
  const bodyHeight = kind === "comet" ? GALAXY_SIZE / 2 : bodySize;

  return (
    <div
      ref={hostRef}
      className={`celestial celestial-${kind}`}
      data-ready="false"
      aria-hidden="true"
    >
      <div className="celestial-drift">
        {kind === "galaxy" || kind === "comet" ? null : (
          <canvas ref={glowRef} className="celestial-glow" width={1} height={1} />
        )}
        {kind === "planet" ? (
          <canvas
            ref={backRef}
            className="celestial-canvas celestial-rings"
            width={RING_SIZE}
            height={RING_SIZE}
          />
        ) : null}
        <canvas
          ref={bodyRef}
          className="celestial-canvas celestial-world"
          width={bodySize}
          height={bodyHeight}
        />
        {kind === "planet" ? (
          <canvas
            ref={frontRef}
            className="celestial-canvas celestial-rings"
            width={RING_SIZE}
            height={RING_SIZE}
          />
        ) : null}
      </div>
    </div>
  );
}
