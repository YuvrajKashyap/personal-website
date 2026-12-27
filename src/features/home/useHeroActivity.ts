"use client";

import { useEffect, useState, type RefObject } from "react";

const HERO_SELECTOR = ".home-hero, .home-light-hero";

export function useHeroActivity<T extends HTMLElement>(
  elementRef: RefObject<T | null>,
) {
  const [isHeroActive, setIsHeroActive] = useState(true);

  useEffect(() => {
    const hero = elementRef.current?.closest<HTMLElement>(HERO_SELECTOR);

    if (!hero) {
      return undefined;
    }

    let inView = false;
    const syncActivity = () => {
      const active = inView && !document.hidden;
      const state = active ? "active" : "paused";
      if (hero.dataset.heroActivity !== state) hero.dataset.heroActivity = state;
      setIsHeroActive(active);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries.at(-1)?.isIntersecting ?? false;
        syncActivity();
      },
      { threshold: 0.01 },
    );

    observer.observe(hero);
    document.addEventListener("visibilitychange", syncActivity);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncActivity);
    };
  }, [elementRef]);

  return isHeroActive;
}
