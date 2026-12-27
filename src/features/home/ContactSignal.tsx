"use client";

import { useEffect, useRef, useState } from "react";

import { PHONE_VISUALS_QUERY, usePhoneVisuals } from "@/lib/motion/phone-visuals";
import { usePrefersReducedMotion } from "@/lib/motion/use-prefers-reduced-motion";
import { CONTACT_COPY_EVENT } from "@/features/home/contact-events";
import { createContactScene, type ContactInit, type ContactInput } from "./contact-scene";

/** Only the page knows about layout, gestures and visibility. Forward input
 * changes, never a queue of frames or copies of the full-resolution surface. */
function bindCanvas(
  canvas: HTMLCanvasElement,
  reduced: boolean,
  send: (message: ContactInput) => void,
) {
  const theme = () => {
    const root = document.documentElement;
    send({
      type: "theme",
      light: root.dataset.theme === "light",
      font: getComputedStyle(root).getPropertyValue("--font-mono").trim(),
    });
  };
  const resize = () => {
    const { width, height } = canvas.getBoundingClientRect();
    send({ type: "resize", width, height, dpr: Math.min(window.devicePixelRatio || 1, 2) });
  };
  const resizeObserver = new ResizeObserver(resize);
  const themeObserver = new MutationObserver(theme);
  resizeObserver.observe(canvas);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  theme();
  resize();

  let inView = false;
  const visibility = () => send({ type: "visibility", inView, hidden: document.hidden });
  const viewObserver = new IntersectionObserver((entries) => {
    inView = entries[entries.length - 1].isIntersecting;
    visibility();
  }, { threshold: 0.05 });

  const pointer = (event: PointerEvent) => {
    const { type, pointerId, pointerType, clientX, clientY } = event;
    if (type !== "pointermove" && type !== "pointerdown" && type !== "pointerup") return;
    if (type === "pointerdown") canvas.setPointerCapture(pointerId);
    const { left, top, height } = canvas.getBoundingClientRect();
    send({ type, pointerId, pointerType, clientX, clientY, x: clientX - left, y: clientY - top, height });
  };
  const leave = () => send({ type: "leave" });
  const copy = () => send({ type: "copy" });

  if (!reduced) {
    viewObserver.observe(canvas);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener(CONTACT_COPY_EVENT, copy);
    canvas.addEventListener("pointermove", pointer, { passive: true });
    canvas.addEventListener("pointerdown", pointer, { passive: true });
    canvas.addEventListener("pointerup", pointer, { passive: true });
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("pointercancel", leave);
  }

  return () => {
    resizeObserver.disconnect();
    themeObserver.disconnect();
    viewObserver.disconnect();
    document.removeEventListener("visibilitychange", visibility);
    window.removeEventListener(CONTACT_COPY_EVENT, copy);
    canvas.removeEventListener("pointermove", pointer);
    canvas.removeEventListener("pointerdown", pointer);
    canvas.removeEventListener("pointerup", pointer);
    canvas.removeEventListener("pointerleave", leave);
    canvas.removeEventListener("pointercancel", leave);
  };
}

export function ContactSignal() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  const phone = usePhoneVisuals();
  const [failed, setFailed] = useState(false);
  const local = phone || reduced || failed;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Wait for the live query when hydrating. A transferred canvas cannot
    // be taken back by the page when the phone renderer starts.
    const media = window.matchMedia(PHONE_VISUALS_QUERY);
    if (phone !== media.matches) return;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const timeOrigin = performance.timeOrigin;

    function runHere(surface: HTMLCanvasElement) {
      const scene = createContactScene(surface, finePointer, reduced, timeOrigin, phone);
      if (!scene) return;
      const disconnect = bindCanvas(surface, reduced, scene.input);
      return () => {
        disconnect();
        scene.stop();
      };
    }

    if (local || typeof Worker === "undefined" || !canvas.transferControlToOffscreen) {
      return runHere(canvas);
    }

    let worker: Worker;
    try {
      worker = new Worker(new URL("./contact-signal.worker.ts", import.meta.url));
    } catch {
      return runHere(canvas);
    }

    let disposed = false;
    let disconnect: (() => void) | undefined;
    // A restored scroll position or a jump to Contact can beat the worker's
    // font loads. Start locally in that case instead of showing a blank globe.
    const approaching = new IntersectionObserver((entries) => {
      if (!disconnect && entries.at(-1)?.isIntersecting) fail();
    }, { rootMargin: "120px 0px" });
    const dispose = () => {
      disposed = true;
      approaching.disconnect();
      window.clearTimeout(timeout);
      disconnect?.();
      worker.terminate();
    };
    // Transfer is irreversible. A failed worker gets a fresh DOM canvas
    // so even a failure after the first frame can use the local renderer.
    const fail = () => {
      if (disposed) return;
      dispose();
      setFailed(true);
    };
    const timeout = window.setTimeout(fail, 4000);
    approaching.observe(canvas);
    worker.onerror = fail;
    worker.onmessageerror = fail;
    worker.onmessage = ({ data }) => {
      if (disposed) return;
      if (data === "failed") return fail();
      if (data === "started") {
        window.clearTimeout(timeout);
        return;
      }
      if (data !== "ready" || disconnect || media.matches) return;
      approaching.disconnect();
      try {
        const surface = canvas.transferControlToOffscreen();
        worker.postMessage({
          type: "init", canvas: surface, finePointer, timeOrigin,
        } satisfies ContactInit, [surface]);
        disconnect = bindCanvas(canvas, false, (input) => worker.postMessage(input));
      } catch {
        fail();
      }
    };
    return dispose;
  }, [local, phone, reduced]);

  return (
    <div className="contact-signal" aria-hidden="true">
      <canvas key={local ? "local" : "animated"} ref={canvasRef} className="contact-signal-canvas" />
    </div>
  );
}
