"use client";

import { useSyncExternalStore } from "react";

const query = "(prefers-reduced-motion: reduce)";

let media: MediaQueryList | undefined;
const getMedia = () => media ??= window.matchMedia(query);

function subscribe(onChange: () => void) {
  const preference = getMedia();
  preference.addEventListener("change", onChange);
  return () => preference.removeEventListener("change", onChange);
}

export const prefersReducedMotion = () => getMedia().matches;
const getServerSnapshot = () => false;

export function usePrefersReducedMotion() {
  return useSyncExternalStore(subscribe, prefersReducedMotion, getServerSnapshot);
}
