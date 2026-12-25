"use client";

import { useEffect } from "react";

import { internalLinkTarget } from "@/lib/navigation/internal-link";

/**
 * Makes internal links load the next page in full. The 404 page needs it:
 * `global-not-found` renders outside the app's layouts, so the router's soft
 * navigation changes the address there but never the page.
 */
export function FullPageLinks() {
  useEffect(() => {
    // Captured on the window, so it runs before next/link, which then leaves
    // the prevented click alone.
    const onClick = (event: MouseEvent) => {
      const url = internalLinkTarget(event);
      if (!url) return;
      event.preventDefault();
      window.location.assign(url);
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
