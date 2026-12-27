"use client";

import { useSyncExternalStore } from "react";

// Match the hero's mobile breakpoint and keep touch phones on the same
// rendering path when turned sideways. Keep the CSS media queries in sync.
export const PHONE_VISUALS_QUERY = "(max-width: 767px), (hover: none) and (pointer: coarse)";

let media: MediaQueryList | undefined;
const getMedia = () => media ??= window.matchMedia(PHONE_VISUALS_QUERY);

function subscribe(onChange: () => void) {
  const query = getMedia();
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const matches = () => getMedia().matches;
const serverSnapshot = () => false;

// Opt in after hydration. Phones never switch to the desktop entrance rules.
const canReplay = () => !matches() && typeof IntersectionObserver !== "undefined";

export function useDesktopReplay() {
  return useSyncExternalStore(subscribe, canReplay, serverSnapshot);
}

export function usePhoneVisuals() {
  return useSyncExternalStore(subscribe, matches, serverSnapshot);
}
