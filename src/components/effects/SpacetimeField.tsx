"use client";

import { useEffect, useRef, useState } from "react";

import { pixelWorker } from "@/components/effects/pixel-worker-client";
import type {
  SpacetimePalette,
  SpacetimeVariant,
  StarSurfaceRemote,
} from "@/components/effects/spacetime-scene";
import type {
  SpacetimeFrame,
  SpacetimeWorkerRequest,
  SpacetimeWorkerResponse,
} from "@/components/effects/spacetime-worker-protocol";
import { PHONE_VISUALS_QUERY } from "@/lib/motion/phone-visuals";
import { createFrameLoop } from "@/lib/performance/animation-runtime";

/** The scene calls SpacetimeField makes, wherever the scene runs. */
type SceneHandle = Readonly<{
  resize: (width: number, height: number, dpr: number) => void;
  setPalette: (palette: SpacetimePalette, light: boolean) => void;
  setCursorHole: (enabled: boolean) => void;
  setScroll: (progress: number) => void;
  setPointer: (x: number, y: number, active: boolean) => void;
  pulse: (x: number, y: number) => void;
  render: (dt: number, frozen: boolean, phoneVisuals: boolean) => void;
  sleep?: () => void;
  dispose: () => void;
}>;

function startSceneWorker(): Worker | null {
  if (
    typeof Worker === "undefined" ||
    typeof OffscreenCanvas === "undefined" ||
    typeof OffscreenCanvas.prototype.transferToImageBitmap !== "function"
  ) {
    return null;
  }
  try {
    return new Worker(new URL("./spacetime.worker.ts", import.meta.url));
  } catch {
    return null;
  }
}

/**
 * The scene in a worker (spacetime.worker.ts), so none of its drawing happens
 * on the page's thread. Inputs are kept and sent with each frame, in the
 * order the scene would have received them. The page decides whether each
 * finished bitmap still matches the visible canvas before displaying it.
 *
 * One frame is drawn at a time: if the worker is still busy, the newest frame
 * waits and carries the time that passed, as a slow frame on the page would.
 * If the worker fails, `onFail` puts the scene back on the page.
 */
function remoteScene(
  worker: Worker,
  canvas: HTMLCanvasElement,
  variant: SpacetimeVariant,
  onFail: () => void,
): SceneHandle | null {
  // On desktop the well can fill millions of pixels. Let the canvas take
  // ownership of the finished bitmap without drawing it into another buffer.
  const bitmap = variant === "well" && !window.matchMedia(PHONE_VISUALS_QUERY).matches
    ? canvas.getContext("bitmaprenderer")
    : null;
  const context = bitmap ? null : canvas.getContext("2d");
  if (!bitmap && !context) return null;
  let scroll = 0;
  let pointerX = 0;
  let pointerY = 0;
  let pointerActive = false;
  let busy = false;
  let discardFrame = false;
  let waiting: SpacetimeFrame | null = null;
  const post = (message: SpacetimeWorkerRequest) => worker.postMessage(message);
  const flush = () => {
    if (busy || !waiting) return;
    busy = true;
    discardFrame = false;
    post(waiting);
    waiting = null;
  };
  worker.onmessage = (event: MessageEvent<SpacetimeWorkerResponse>) => {
    const message = event.data;
    if (message.type === "failed") {
      onFail();
      return;
    }
    busy = false;
    const frame = message.frame;
    if (frame) {
      // A frame drawn before a resize is dropped; the next one fits.
      if (!discardFrame && frame.width === canvas.width && frame.height === canvas.height) {
        if (bitmap) {
          try {
            bitmap.transferFromImageBitmap(frame);
          } catch {
            frame.close();
            onFail();
            return;
          }
        } else if (context) {
          context.globalCompositeOperation = "copy";
          context.drawImage(frame, 0, 0);
        }
      }
      frame.close();
    }
    flush();
  };
  worker.onerror = onFail;
  worker.onmessageerror = onFail;
  post({ type: "init", variant });
  return {
    resize: (width, height, dpr) => {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      post({ type: "resize", width, height, dpr });
    },
    setPalette: (palette, light) => post({ type: "palette", palette, light }),
    setCursorHole: (enabled) => post({ type: "hole", enabled }),
    setScroll: (progress) => {
      scroll = progress;
    },
    setPointer: (x, y, active) => {
      pointerX = x;
      pointerY = y;
      pointerActive = active;
    },
    pulse: (x, y) => post({ type: "pulse", x, y }),
    sleep: () => {
      // Drop the queued render and close the outstanding bitmap on arrival.
      waiting = null;
      discardFrame = true;
    },
    render: (dt, frozen, phoneVisuals) => {
      const carried = waiting && !waiting.frozen ? waiting.dt : 0;
      waiting = {
        type: "frame",
        dt: frozen ? 0 : carried + dt,
        frozen,
        phoneVisuals,
        scroll,
        pointerX,
        pointerY,
        pointerActive,
      };
      flush();
    },
    dispose: () => {
      worker.onmessage = null;
      worker.onerror = null;
      worker.onmessageerror = null;
      worker.terminate();
    },
  };
}

// Without a scene worker the scene runs here, as it always did, and the pixel
// worker paints the star's surface a frame ahead when it can.
const starRemote: StarSurfaceRemote = {
  paint: (t, core, mid, edge, done) => pixelWorker.paintStar(t, core, mid, edge, done),
  recycle: (pixels) => pixelWorker.recycleStar(pixels),
};

async function localScene(
  canvas: HTMLCanvasElement,
  variant: SpacetimeVariant,
): Promise<SceneHandle | null> {
  const context = canvas.getContext("2d");
  if (!context) return null;
  const { createSpacetimeScene } = await import("@/components/effects/spacetime-scene");
  const scene = createSpacetimeScene(variant, starRemote);
  return {
    resize: (width, height, dpr) => {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      scene.resize(width, height, dpr);
    },
    setPalette: scene.setPalette,
    setCursorHole: scene.setCursorHole,
    setScroll: scene.setScroll,
    setPointer: scene.setPointer,
    pulse: scene.pulse,
    render: (dt, frozen, phoneVisuals) => scene.render(context, dt, frozen, phoneVisuals),
    dispose: () => {},
  };
}

type SpacetimeFieldProps = Readonly<{
  variant?: SpacetimeVariant;
  className?: string;
}>;

function readPalette(element: HTMLElement): SpacetimePalette {
  const style = getComputedStyle(element);
  const read = (name: string, fallback: string) =>
    style.getPropertyValue(name).trim() || fallback;

  return {
    line: read("--spacetime-line", "92 124 255"),
    lineDeep: read("--spacetime-line-deep", "204 150 255"),
    body: read("--spacetime-body", "214 224 255"),
    starCore: read("--spacetime-star-core", "255 244 214"),
    starMid: read("--spacetime-star-mid", "255 186 96"),
    starEdge: read("--spacetime-star-edge", "214 84 30"),
    void: read("--spacetime-void", "3 4 6"),
    alpha: Number.parseFloat(read("--spacetime-alpha", "0.6")) || 0.6,
  };
}

/**
 * Living spacetime fabric. Decorative only: it sits behind real content,
 * never takes pointer events, pauses off screen, and renders a single still
 * frame for reduced-motion users.
 */
export function SpacetimeField({ variant = "hero", className }: SpacetimeFieldProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [local, setLocal] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    let disposed = false;
    let stop: (() => void) | null = null;
    const run = (scene: SceneHandle | null) => {
      if (disposed || !scene) {
        scene?.dispose();
        return;
      }
      stop = runField(host, scene, variant);
    };
    // A bitmap canvas cannot switch to 2D. Remount a fresh local canvas if
    // the worker fails, including after it has delivered its first frame.
    const fallBack = () => {
      if (disposed) return;
      stop?.();
      stop = null;
      setLocal(true);
    };

    const worker = local ? null : startSceneWorker();
    const remote = worker ? remoteScene(worker, canvas, variant, fallBack) : null;
    if (remote) run(remote);
    else {
      worker?.terminate();
      void localScene(canvas, variant).then((scene) => {
        // React may restore a retained bitmap canvas after the worker or
        // desktop presenter becomes unavailable. Retry once on a new canvas.
        if (!scene && !local) fallBack();
        else run(scene);
      });
    }

    return () => {
      disposed = true;
      stop?.();
    };
  }, [variant, local]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className={`spacetime-field spacetime-field-${variant}${className ? ` ${className}` : ""}`}
    >
      <canvas key={local ? "local" : variant} ref={canvasRef} />
    </div>
  );
}

/** Drives the scene from the page: size, palette, scroll, pointer, frames. */
function runField(host: HTMLDivElement, scene: SceneHandle, variant: SpacetimeVariant) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const phone = variant === "well" ? window.matchMedia(PHONE_VISUALS_QUERY) : null;
  let phoneVisuals = phone?.matches ?? false;

  let rect: DOMRect;
  let originY = 0;
  let originX = 0;
  let scrollY = 0;
  let scrollX = 0;
  let viewport = 1;
  let rectDirty = false;
  let visible = false;
  let lastTime = 0;
  let pointerX = 0;
  let pointerY = 0;
  let pointerSeen = false;

  const applyPalette = () =>
    scene.setPalette(
      readPalette(host),
      document.documentElement.dataset.theme === "light",
    );

  // Over the footer well the site cursor steps aside and the scene draws
  // the pointer as a tiny black hole instead.
  let holeMode = false;
  const setHoleMode = (next: boolean) => {
    if (next === holeMode) return;
    holeMode = next;
    scene.setCursorHole(next);
    if (next) document.documentElement.dataset.cursorMode = "blackhole";
    else delete document.documentElement.dataset.cursorMode;
  };

  const readScroll = () => {
    scrollY = window.scrollY;
    scrollX = window.scrollX;
  };

  const measure = () => {
    rect = host.getBoundingClientRect();
    readScroll();
    originX = rect.left + scrollX;
    originY = rect.top + scrollY;
    viewport = window.innerHeight || 1;
    rectDirty = false;
  };

  const resize = () => {
    measure();
    const dpr = Math.min(window.devicePixelRatio || 1, coarsePointer ? 1.5 : 2);
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    if (width === 0 || height === 0) return;
    scene.resize(width, height, dpr);
  };

  const syncInputs = () => {
    if (rectDirty) measure();

    const top = originY - scrollY;
    const progress =
      variant === "hero"
        ? -top / Math.max(1, rect.height)
        : (top + rect.height - viewport) / Math.max(1, rect.height);
    scene.setScroll(progress);

    const x = pointerX + scrollX - originX;
    const y = pointerY - top;
    const inside =
      pointerSeen && x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
    scene.setPointer(x, y, inside);
    if (variant === "well") {
      setHoleMode(inside && !coarsePointer && !reducedMotion.matches);
    }
  };

  const loop = createFrameLoop(
    (callback) => window.requestAnimationFrame(callback),
    (frame) => window.cancelAnimationFrame(frame),
    (time) => {
      const dt = lastTime === 0 ? 0.016 : (time - lastTime) / 1000;
      lastTime = time;
      syncInputs();
      scene.render(dt, false, phoneVisuals);
      return visible && !document.hidden && !reducedMotion.matches;
    },
  );

  const drawStill = () => {
    syncInputs();
    scene.render(0, true, phoneVisuals);
  };

  // The first palette read and sizing wait for the ResizeObserver's initial
  // callback. It runs before the first paint, once style and layout are
  // already done, so mounting forces no style recalc or layout of its own.
  let ready = false;

  const wake = () => {
    if (!ready) return;
    if (!visible || document.hidden) {
      loop.stop();
      scene.sleep?.();
      return;
    }
    if (reducedMotion.matches) {
      loop.stop();
      drawStill();
      return;
    }
    if (!loop.isRunning()) {
      lastTime = 0;
      loop.start();
    }
  };

  const onPhoneChange = (event: MediaQueryListEvent) => {
    phoneVisuals = event.matches;
    wake();
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    pointerSeen = true;
  };

  const onPointerDown = (event: PointerEvent) => {
    if (!ready || reducedMotion.matches || !visible) return;
    measure();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
    scene.pulse(x, y);
  };

  const onScroll = () => {
    // The footer moves with the page. Keep its document position between
    // layout changes, even when scroll events arrive faster than frames.
    if (variant === "well") readScroll();
    else rectDirty = true;
  };

  const resizeObserver = new ResizeObserver((entries) => {
    if (ready && !entries.some((entry) => entry.target === host)) {
      measure();
      return;
    }
    if (!ready) {
      ready = true;
      applyPalette();
    }
    resize();
    wake();
  });
  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      visible = entries.at(-1)?.isIntersecting ?? false;
      if (!visible) setHoleMode(false);
      wake();
    },
    { rootMargin: "80px" },
  );
  // The palette lives in CSS tokens, so a theme switch just re-reads them.
  const themeObserver = new MutationObserver(() => {
    if (!ready) return;
    applyPalette();
    wake();
  });

  resizeObserver.observe(host);
  if (variant === "well") resizeObserver.observe(document.body);
  intersectionObserver.observe(host);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerdown", onPointerDown, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", measure);
  document.addEventListener("visibilitychange", wake);
  reducedMotion.addEventListener("change", wake);
  phone?.addEventListener("change", onPhoneChange);

  return () => {
    loop.stop();
    setHoleMode(false);
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    themeObserver.disconnect();
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", measure);
    document.removeEventListener("visibilitychange", wake);
    reducedMotion.removeEventListener("change", wake);
    phone?.removeEventListener("change", onPhoneChange);
    scene.dispose();
  };
}
