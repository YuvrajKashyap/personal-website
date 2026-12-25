"use client";

import { usePathname } from "next/navigation";

/** Internal path of the prerendered light copy of Home (see next.config.ts). */
const HOME_LIGHT_PATH = "/home-light";

/**
 * `usePathname`, with the light copy of Home reported as `/`. That page is
 * prerendered at its own path, so without this its HTML would be built for a
 * different route from the `/` the visitor is actually on.
 */
export function useSitePathname() {
  const pathname = usePathname();
  return pathname === HOME_LIGHT_PATH ? "/" : pathname;
}
