"use client";

import {
  type CSSProperties,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { heroMedia } from "@/config/media";
import { usePrefersReducedMotion } from "@/lib/motion/use-prefers-reduced-motion";

type HeroVideoMedia = (typeof heroMedia)["singularity"];
type HeroVideoVariant = "dark" | "light";
type HeroVideoViewport = "mobile" | "desktop";

const DESKTOP_VIEWPORT_QUERY = "(min-width: 768px)";
const TABLET_POSTER_QUERY = "(min-width: 641px) and (max-width: 1024px)";
const MOBILE_VIDEO_MEDIA =
  "(prefers-reduced-motion: no-preference) and (max-width: 767px)";
const DESKTOP_VIDEO_MEDIA =
  "(prefers-reduced-motion: no-preference) and (min-width: 768px)";

function subscribeToViewport(callback: () => void) {
  const queries = [
    window.matchMedia(DESKTOP_VIEWPORT_QUERY),
    window.matchMedia(TABLET_POSTER_QUERY),
  ];
  for (const query of queries) query.addEventListener("change", callback);
  return () => {
    for (const query of queries) query.removeEventListener("change", callback);
  };
}

function getViewportSnapshot(): HeroVideoViewport | "tablet" {
  if (!window.matchMedia(DESKTOP_VIEWPORT_QUERY).matches) return "mobile";
  return window.matchMedia(TABLET_POSTER_QUERY).matches ? "tablet" : "desktop";
}

function getViewportServerSnapshot() {
  return null;
}

function HeroVideoLayer({
  media,
  poster,
  variant,
  viewport,
}: {
  media: HeroVideoMedia;
  poster?: string;
  variant: HeroVideoVariant;
  viewport: HeroVideoViewport;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isInViewRef = useRef(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  // True once the fade over the poster has finished (see `-settled` in
  // globals.css, which then stacks the two in a cheaper order).
  const [hasFadedIn, setHasFadedIn] = useState(false);
  // On desktop the ivory hero plays footage that is already ivory.
  const baked = variant === "light" && viewport === "desktop";

  const requestPlayback = useCallback(() => {
    const video = videoRef.current;

    if (!video || !isInViewRef.current || document.hidden) {
      return;
    }

    video.muted = true;
    video.defaultMuted = true;

    const playRequest = video.play();

    if (playRequest !== undefined) {
      playRequest
        .then(() => {
          setIsVideoPlaying(true);
        })
        .catch(() => {
          setIsVideoPlaying(false);
        });
    }
  }, []);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        isInViewRef.current = entries.at(-1)?.isIntersecting ?? false;

        if (isInViewRef.current && !document.hidden) {
          requestPlayback();
        } else {
          video.pause();
        }
      },
      { threshold: 0.01 },
    );

    // The footage scales past the bottom of the hero during its exit.
    // Use the actual clip boundary, not the oversized video underneath.
    observer.observe(viewport === "mobile" ? video : video.closest("section") ?? video);

    // iOS blocks or pauses autoplay aggressively (Low Power Mode, tab
    // switches) and there is no API to override it — but ANY user gesture
    // unlocks playback. So: retry on every available signal (any touch,
    // click, or scroll anywhere on the page, page visibility, load
    // progress), plus a burst of retries during the first seconds. The
    // video starts on its own or at the user's very first interaction,
    // without them ever touching a play button.
    function retryPlayback() {
      if (isInViewRef.current && video && video.paused && !video.ended) {
        requestPlayback();
      }
    }

    const gestureEvents = [
      "touchstart",
      "touchend",
      "pointerdown",
      "click",
      "scroll",
    ] as const;

    for (const eventName of gestureEvents) {
      window.addEventListener(eventName, retryPlayback, { passive: true });
    }

    const onVisibilityChange = () => {
      if (document.hidden) video.pause();
      else retryPlayback();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pageshow", retryPlayback);
    window.addEventListener("focus", retryPlayback);

    const retryBurst = window.setInterval(retryPlayback, 800);
    const stopBurst = window.setTimeout(
      () => window.clearInterval(retryBurst),
      8000,
    );

    return () => {
      isInViewRef.current = false;
      observer.disconnect();

      for (const eventName of gestureEvents) {
        window.removeEventListener(eventName, retryPlayback);
      }

      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pageshow", retryPlayback);
      window.removeEventListener("focus", retryPlayback);
      window.clearInterval(retryBurst);
      window.clearTimeout(stopBurst);
      video.pause();
    };
  }, [requestPlayback, viewport]);

  return (
    <video
      ref={videoRef}
      className={`home-hero-video home-hero-video-${viewport}${
        isVideoPlaying ? " home-hero-video-ready" : ""
      }${isVideoPlaying && hasFadedIn ? " home-hero-video-settled" : ""}`}
      onTransitionEnd={(event) => {
        if (event.propertyName === "opacity") setHasFadedIn(isVideoPlaying);
      }}
      poster={poster}
      style={
        poster
          ? undefined
          : { "--hero-video-poster": `url("${media.poster}")` } as CSSProperties
      }
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden="true"
      disablePictureInPicture
      onCanPlay={requestPlayback}
      onLoadedData={requestPlayback}
      onPlaying={() => {
        setIsVideoPlaying(true);
      }}
      onPause={() => {
        // Paused while on screen (iOS Low Power Mode etc.): immediately try
        // to resume; only if iOS refuses do we fade back to the poster so a
        // frozen frame with a play glyph is never shown.
        const video = videoRef.current;

        if (!isInViewRef.current || !video || video.ended || document.hidden) {
          return;
        }

        requestPlayback();
        window.setTimeout(() => {
          if (isInViewRef.current && video.paused && !video.ended) {
            setIsVideoPlaying(false);
          }
        }, 350);
      }}
      onError={() => {
        setIsVideoPlaying(false);
      }}
    >
      {viewport === "mobile" ? (
        <>
          <source
            media={MOBILE_VIDEO_MEDIA}
            src={media.videoMobileWebm}
            type="video/webm"
          />
          <source
            media={MOBILE_VIDEO_MEDIA}
            src={media.videoMobileMp4}
            type="video/mp4"
          />
        </>
      ) : (
        <>
          <source
            media={DESKTOP_VIDEO_MEDIA}
            src={baked ? media.videoLightWebm : media.videoWebm}
            type="video/webm"
          />
          <source
            media={DESKTOP_VIDEO_MEDIA}
            src={baked ? media.videoLightMp4 : media.videoMp4}
            type="video/mp4"
          />
        </>
      )}
    </video>
  );
}

type HeroVideoBackgroundProps = {
  variant?: HeroVideoVariant;
};

export function HeroVideoBackground({
  variant = "dark",
}: HeroVideoBackgroundProps) {
  const media = heroMedia.singularity;
  const reducedMotion = usePrefersReducedMotion();
  const viewport = useSyncExternalStore(
    subscribeToViewport,
    getViewportSnapshot,
    getViewportServerSnapshot,
  );
  // Keep the phone sources in the initial HTML. The native poster ignores
  // source media queries, so wait until we can match the visible picture.
  const videoViewport = viewport === "tablet" ? "desktop" : viewport ?? "mobile";
  let poster: string | undefined;
  if (viewport === "mobile") poster = media.poster;
  else if (viewport && variant === "light") poster = media.posterLight;
  else if (viewport === "tablet") poster = media.posterTablet;
  else if (viewport === "desktop") poster = media.poster;

  return (
    <div className={`home-hero-media home-hero-media-${variant}`} aria-hidden="true">
      <picture className="home-hero-poster">
        {variant === "light" && (
          <source media={DESKTOP_VIEWPORT_QUERY} srcSet={media.posterLight} />
        )}
        <source media={TABLET_POSTER_QUERY} srcSet={media.posterTablet} />
        <source
          media="(max-width: 640px) and (prefers-reduced-motion: reduce)"
          srcSet={media.posterMobile}
        />
        <img
          src={media.poster}
          alt=""
          fetchPriority="high"
          decoding="async"
          className="home-hero-image"
        />
      </picture>

      {!reducedMotion && (
        <HeroVideoLayer
          key={videoViewport}
          media={media}
          poster={poster}
          variant={variant}
          viewport={videoViewport}
        />
      )}
      {/* Drawn by HeroLens: the footage redrawn through the cursor's lens. It
          sits here, above the video and under this layer's own washes, so it
          inherits exactly the treatment the footage gets in each theme. */}
      {/* On phones the ivory hero stacks the poster and the video, both multiplied.
          This second canvas mirrors the lens copy so it can stand in for the
          poster the same way the first stands in for the video. */}
      <canvas className="home-hero-lens-under" />
      <canvas className="home-hero-lens" data-active="false" />
    </div>
  );
}
