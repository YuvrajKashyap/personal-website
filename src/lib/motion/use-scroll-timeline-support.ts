"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const supported = () => CSS.supports("animation-timeline: view()");
const assumed = () => true;

/**
 * Whether the browser can run animations straight off the scroll position
 * (CSS scroll timelines). Those move in the same step as the page itself, so
 * they can neither trail nor jitter. Where false, scripts follow the scroll.
 */
export function useScrollTimelineSupport() {
  return useSyncExternalStore(subscribe, supported, assumed);
}
