"use client";

import { useEffect, useRef } from "react";

import { createStarfield, type CosmosTheme } from "@/components/effects/cosmos-scene";
import { createLensSky, type LensSky } from "@/components/effects/lens-sky";
import { createFrameLoop } from "@/lib/performance/animation-runtime";

/** Star ink per theme, as 0..1 rgb for the shader (it has no lettering here). */
const SKY_INK: Record<CosmosTheme, { star: number[]; title: number[] }> = {
  dark: { star: [1, 1, 1], title: [1, 1, 1] },
  light: { star: [0.36, 0.16, 0.13], title: [0.36, 0.16, 0.13] },
};

function readTheme(): CosmosTheme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

/**
 * The mail page's night sky, in the same universe as Home.
 *
 * On desktop the stars are the lens shader, so the cursor is a gravitational
 * lens that bends them, exactly as it does on Home. Touch devices and browsers without WebGL get the
 * 2D starfield, and reduced-motion users a single still frame of it.
 * Decorative only; it never takes pointer events and pauses with the tab.
 */
export function MailSky({ className }: Readonly<{ className?: string }>) {
  const lensRef = useRef<HTMLCanvasElement>(null);
  const starsRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const lensCanvas = lensRef.current;
    const starsCanvas = starsRef.current;
    const context = starsCanvas?.getContext("2d");
    if (!lensCanvas || !starsCanvas || !context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
    const startup = new AbortController();
    let sky: LensSky | null = null;
    const starfield = createStarfield(coarsePointer ? 260 : 520);
    let skyLive = false;

    let width = 1;
    let height = 1;
    let lastTime = 0;
    let elapsed = 0;
    let pointerX = 0;
    let pointerY = 0;
    let pointerSeen = false;
    let lensX = 0;
    let lensY = 0;
    let theta = 0;
    let ring = 0;

    const applyMode = () => {
      lensCanvas.style.display = skyLive ? "" : "none";
      starsCanvas.style.display = skyLive ? "none" : "";
    };

    const applyTheme = () => {
      const theme = readTheme();
      starfield.setTheme(theme);
      sky?.setTheme(theme === "light", SKY_INK[theme].star, SKY_INK[theme].title);
    };

    const measure = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, coarsePointer ? 1.25 : 1.5);
      starsCanvas.width = skyLive ? 1 : Math.round(width * dpr);
      starsCanvas.height = skyLive ? 1 : Math.round(height * dpr);
      starfield.resize(width, height, dpr);
      sky?.resize(width, height, dpr);
    };

    const frame = (dt: number, frozen: boolean) => {
      elapsed += dt;
      if (sky && skyLive && sky.isLost()) {
        skyLive = false;
        sky.dispose();
        sky = null;
        measure();
        applyMode();
      }

      if (sky && skyLive) {
        // Until the pointer moves, a mass of its own wanders the sky.
        const targetX = pointerSeen ? pointerX : width * (0.5 + 0.3 * Math.sin(elapsed * 0.21));
        const targetY = pointerSeen
          ? pointerY
          : height * (0.46 + 0.12 * Math.sin(elapsed * 0.29 + 1.1));
        const follow = dt > 0 ? 1 - Math.exp(-dt * 10) : 1;
        lensX += (targetX - lensX) * follow;
        lensY += (targetY - lensY) * follow;
        const size = Math.min(100, Math.max(56, Math.min(width, height) * 0.09));
        const ease = dt > 0 ? 1 - Math.exp(-dt * 4) : 1;
        theta += ((pointerSeen ? size : size * 0.8) - theta) * ease;
        ring += (0.14 - ring) * ease;
        sky.render(
          { time: elapsed, scroll: 0, lensX, lensY, theta, ring, stretch: 0 },
          -1,
          null,
          -1,
          null,
        );
      } else {
        starfield.setBurst(0);
        starfield.render(context, dt, 0, frozen);
      }
    };

    const loop = createFrameLoop(
      (callback) => window.requestAnimationFrame(callback),
      (handle) => window.cancelAnimationFrame(handle),
      (time) => {
        const dt = lastTime === 0 ? 0.016 : Math.min(0.05, (time - lastTime) / 1000);
        lastTime = time;
        frame(dt, false);
        return !document.hidden && !reducedMotion.matches;
      },
    );

    const wake = () => {
      if (reducedMotion.matches) {
        loop.stop();
        frame(0, true);
        return;
      }
      if (!document.hidden) {
        lastTime = 0;
        loop.start();
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      starfield.setPointer(event.clientX / width, event.clientY / height);
      if (!pointerSeen) {
        pointerSeen = true;
        if (theta < 1) {
          lensX = pointerX;
          lensY = pointerY;
        }
      }
    };

    const onResize = () => {
      measure();
      wake();
    };

    const themeObserver = new MutationObserver(() => {
      applyTheme();
      wake();
    });

    applyMode();
    applyTheme();
    measure();
    lensX = width / 2;
    lensY = height * 0.46;
    if (!coarsePointer && !reducedMotion.matches) {
      void createLensSky(lensCanvas, 1, startup.signal).then((ready) => {
        if (startup.signal.aborted) {
          ready?.dispose();
          return;
        }
        if (!ready) return;
        sky = ready;
        skyLive = true;
        applyTheme();
        measure();
        frame(0, reducedMotion.matches);
        applyMode();
      });
    }
    wake();
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", wake);
    reducedMotion.addEventListener("change", wake);

    return () => {
      startup.abort();
      loop.stop();
      sky?.dispose();
      themeObserver.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", wake);
      reducedMotion.removeEventListener("change", wake);
    };
  }, []);

  return (
    <div className={className} aria-hidden="true">
      <canvas ref={lensRef} />
      <canvas ref={starsRef} />
    </div>
  );
}
