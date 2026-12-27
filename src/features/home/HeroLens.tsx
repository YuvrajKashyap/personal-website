"use client";

import { useEffect, useRef } from "react";

import { createVideoLens, sizeLensCanvas, type VideoLensSource } from "@/components/effects/video-lens";
import { prefersReducedMotion, usePrefersReducedMotion } from "@/lib/motion/use-prefers-reduced-motion";

/**
 * Makes the hero respond to the cursor as a mass.
 *
 * A WebGL copy of the black-hole footage, redrawn through a gravitational
 * lens at the cursor, so the cursor visibly bends the singularity itself.
 * Decorative and asleep until the pointer moves over the hero.
 *
 * Both themes get it. The real video and poster stay underneath. Touch devices,
 * reduced-motion users and browsers without WebGL simply never wake it.
 */
export function HeroLens() {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const section = anchorRef.current?.closest("section");
    const lensCanvas = section?.querySelector<HTMLCanvasElement>("canvas.home-hero-lens");
    const underCanvas = section?.querySelector<HTMLCanvasElement>("canvas.home-hero-lens-under");
    if (!lensCanvas || !section) return;
    if (reducedMotion || prefersReducedMotion()) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const startup = new AbortController();
    let lens: Awaited<ReturnType<typeof createVideoLens>> = null;
    const under = underCanvas?.getContext("2d") ?? null;
    let lensUsable = true;

    // The hero is first on Home. Only its children scale during the dive,
    // so its document coordinates stay valid between resizes.
    let left = 0;
    let top = 0;
    let bottom = 0;
    let scrollX = 0;
    let scrollY = 0;
    let width = 1;
    let height = 1;
    let frame = 0;
    let lastTime = 0;
    let inside = false;
    let pointerX = 0;
    let pointerY = 0;
    let lensX = 0;
    let lensY = 0;
    let theta = 0;
    const fit = { left: 0, top: 0, width: 1, height: 1 };

    // The mirror layer only exists in the ivory hero (CSS hides it in the
    // dark one). When hidden, skip both its backing store and the copy.
    let mirror = false;
    let needsResize = true;
    let dpr = 1;
    let ivory = false;

    const measure = () => {
      const rect = section.getBoundingClientRect();
      scrollX = window.scrollX;
      scrollY = window.scrollY;
      left = rect.left + scrollX;
      top = rect.top + scrollY;
      bottom = rect.bottom + scrollY;
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      mirror = !!underCanvas && getComputedStyle(underCanvas).display !== "none";
      // Same condition as the baked footage in HeroVideoBackground.
      ivory = section.classList.contains("home-light-hero") &&
        window.matchMedia("(min-width: 768px)").matches;
      needsResize = true;
    };

    const image = section.querySelector<HTMLImageElement>("img.home-hero-image");
    let video: HTMLVideoElement | null = null;

    /** The frame to copy: the live video once it has data, else the poster. */
    const source = (): VideoLensSource | null => {
      // HeroVideoBackground replaces the video at the mobile breakpoint.
      if (!video?.isConnected) {
        video = section.querySelector<HTMLVideoElement>("video.home-hero-video");
      }
      // Copy the video only while the page itself is showing it; until then
      // the poster is what is on screen, so that is what gets bent.
      if (
        video &&
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        video.classList.contains("home-hero-video-ready")
      ) {
        return video;
      }
      if (image && image.complete && image.naturalWidth > 0) return image;
      return null;
    };

    /** Same placement as `object-fit: cover; object-position: right center`. */
    const place = (media: VideoLensSource) => {
      const sourceWidth = "videoWidth" in media ? media.videoWidth : media.naturalWidth;
      const sourceHeight = "videoHeight" in media ? media.videoHeight : media.naturalHeight;
      const scale = Math.max(width / sourceWidth, height / sourceHeight);
      fit.width = sourceWidth * scale;
      fit.height = sourceHeight * scale;
      fit.left = width - fit.width;
      fit.top = (height - fit.height) / 2;
    };

    const setActive = (active: boolean) => {
      const next = active ? "true" : "false";
      if (lensCanvas.dataset.active !== next) lensCanvas.dataset.active = next;
    };

    const draw = () => {
      if (!lens) return;
      const media = source();
      if (!media || theta <= 0.6) {
        lens.sleep();
        setActive(false);
        return;
      }
      // Apply any later resizes only when the lens is visible.
      if (needsResize) {
        lens.resize(width, height, dpr);
        lens.setIvory(ivory);
        if (underCanvas && mirror) {
          sizeLensCanvas(underCanvas, width, height, dpr);
        }
        needsResize = false;
      }
      place(media);
      const result = lens.render(media, fit, lensX, lensY, theta, 0.24);
      if (!result) {
        lensUsable = false;
        setActive(false);
        return;
      }
      if (lensCanvas.style.visibility) lensCanvas.style.visibility = "";
      // Mirror the frame for the layer that replaces the poster (ivory hero).
      if (result === "drawn" && mirror && under && underCanvas && "videoWidth" in media) {
        under.drawImage(lensCanvas, 0, 0, underCanvas.width, underCanvas.height);
      }
      // The ivory hero shows the video over the poster only once the video is
      // playing; say which one was copied so the styles can match that state.
      const next = "videoWidth" in media ? "video" : "image";
      if (lensCanvas.dataset.source !== next) lensCanvas.dataset.source = next;
      setActive(true);
    };

    const tick = (time: number) => {
      frame = 0;
      const dt = lastTime === 0 ? 0.016 : Math.min(0.05, (time - lastTime) / 1000);
      lastTime = time;

      const size = Math.min(96, Math.max(52, Math.min(width, height) * 0.085));
      const follow = 1 - Math.exp(-dt * 11);
      lensX += (pointerX - lensX) * follow;
      lensY += (pointerY - lensY) * follow;
      theta += ((inside ? size : 0) - theta) * (1 - Math.exp(-dt * 5));

      // Both heroes clip the media at the section edge. Offscreen, keep
      // only the shrinking lens's motion for a quick scroll reversal.
      if (scrollY < bottom) {
        draw();
      } else if (!lensCanvas.style.visibility) {
        // Hide the last frame until we draw again. Otherwise a stale,
        // full-size lens could show during the dark theme's opacity fade.
        lensCanvas.style.visibility = "hidden";
        lens?.sleep();
      }

      if (lensUsable && (inside || theta > 0.6)) {
        frame = window.requestAnimationFrame(tick);
      } else {
        lastTime = 0;
        setActive(false);
      }
    };

    const wake = () => {
      if (lens && lensUsable && !document.hidden && frame === 0) {
        frame = window.requestAnimationFrame(tick);
      }
    };

    let clientX = 0;
    let clientY = 0;
    let pointerKnown = false;

    /** Places the pointer against the hero as it sits right now. */
    const trackPointer = () => {
      const x = clientX + scrollX - left;
      const y = clientY + scrollY - top;
      const nowInside =
        scrollY < bottom && x >= 0 && y >= 0 && x <= width && y <= bottom - top;
      if (nowInside && !inside) {
        // Arrive at the cursor instead of sweeping in from the last position.
        if (theta < 1) {
          lensX = x;
          lensY = y;
        }
      }
      inside = nowInside;
      if (inside) {
        pointerX = x;
        pointerY = y;
        wake();
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      clientX = event.clientX;
      clientY = event.clientY;
      pointerKnown = true;
      trackPointer();
    };

    // Scrolling moves the hero under a still cursor. Without this, a wheel
    // scroll away from the hero leaves `inside` stuck on and the lens
    // rendering offscreen until the mouse moves again.
    const onScroll = () => {
      scrollX = window.scrollX;
      scrollY = window.scrollY;
      if (pointerKnown) trackPointer();
    };

    const onLeave = () => {
      pointerKnown = false;
      inside = false;
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (frame !== 0) window.cancelAnimationFrame(frame);
        frame = 0;
        lens?.sleep();
      } else if (inside || theta > 0.6) {
        wake();
      }
    };

    let started = false;
    const resizeObserver = new ResizeObserver(() => {
      measure();
      if (pointerKnown) trackPointer();
      if (started || startup.signal.aborted) return;
      started = true;
      // Changing a live WebGL buffer can stall the first pointer frame.
      // Use the initial measurement before the browser allocates it.
      sizeLensCanvas(lensCanvas, width, height, dpr);
      void createVideoLens(lensCanvas, startup.signal).then((ready) => {
        if (startup.signal.aborted) {
          ready?.dispose();
          return;
        }
        lens = ready;
        if (inside) wake();
      });
    });
    resizeObserver.observe(section);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      startup.abort();
      if (frame !== 0) window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      setActive(false);
      lensCanvas.style.visibility = "";
      lens?.dispose();
    };
  }, [reducedMotion]);

  return (
    <span ref={anchorRef} hidden />
  );
}
