"use client";

import { useSitePathname } from "@/lib/navigation/site-pathname";
import { useEffect, useRef } from "react";

import { isPrivatePath, publicAnalyticsUrl, sanitizeAnalyticsProperties } from "./privacy";
import { createLazyEventSink } from "@/lib/performance/runtime-utils";

const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;

type PostHogClient = (typeof import("posthog-js"))["default"];
type AnalyticsEvent = {
  name: string;
  properties: Record<string, unknown>;
};

/** Resolves once the page has not scrolled for a moment, or after `limit` ms at most. */
function whenNotScrolling(quietMs: number, limit: number) {
  return new Promise<void>((resolve) => {
    let quiet = 0;
    const done = () => {
      window.clearTimeout(quiet);
      window.clearTimeout(cap);
      window.removeEventListener("scroll", restart);
      resolve();
    };
    const restart = () => {
      window.clearTimeout(quiet);
      quiet = window.setTimeout(done, quietMs);
    };
    const cap = window.setTimeout(done, limit);
    window.addEventListener("scroll", restart, { passive: true });
    restart();
  });
}

/**
 * Resolves once the page has finished loading, the main thread has a free
 * moment (or 2.5s after load at the latest) and the reader is not in the
 * middle of a scroll (for up to 6s more). PostHog and the scripts it pulls in
 * are ~100KB; on a first visit compiling them takes a long task, which would
 * cost frames mid-scroll. Events captured before then are queued and sent in
 * order.
 */
function afterPageSettles() {
  return new Promise<void>((resolve) => {
    const idle = () => {
      const ready = () => void whenNotScrolling(800, 6000).then(resolve);
      // Safari has no requestIdleCallback.
      if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(ready, { timeout: 2500 });
      } else {
        setTimeout(ready, 1200);
      }
    };
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
  });
}

let initializedClient: PostHogClient | undefined;

async function loadPublicClient(key: string, active: () => boolean) {
  if (!active()) return null;
  const { default: posthog } = await import("posthog-js");
  if (!active()) return null;
  if (!initializedClient) {
    posthog.init(key, {
      api_host: "https://us.i.posthog.com",
      autocapture: false,
      capture_pageleave: false,
      capture_pageview: false,
      disable_session_recording: true,
      disable_capture_url_hashes: true,
      save_referrer: false,
      save_campaign_params: false,
      person_profiles: "identified_only",
      before_send(event) {
        if (!event || isPrivatePath(window.location.pathname)) return null;
        const origin = window.location.origin;
        event.properties = sanitizeAnalyticsProperties(event.properties, origin);
        if (event.$set) event.$set = sanitizeAnalyticsProperties(event.$set, origin);
        if (event.$set_once) event.$set_once = sanitizeAnalyticsProperties(event.$set_once, origin);
        return event;
      },
    });
    initializedClient = posthog;
  }
  return initializedClient;
}

function getLinkEvent(anchor: HTMLAnchorElement) {
  const href = anchor.getAttribute("href");

  if (!href || href.startsWith("#") || href.startsWith("javascript:")) {
    return null;
  }

  if (href.startsWith("mailto:")) {
    return { destination: "email", event: "portfolio_contact_intent" };
  }

  const target = new URL(href, window.location.href);

  if (target.pathname.startsWith("/media/resume/")) {
    return { destination: "resume", event: "portfolio_resume_opened" };
  }

  if (target.origin !== window.location.origin) {
    return {
      destination: target.hostname,
      event: "portfolio_outbound_link_clicked",
    };
  }

  return null;
}

/**
 * Captures high-signal portfolio behavior without recording form fields,
 * session replay, or activity on private/admin routes.
 */
export function PostHogAnalytics() {
  const pathname = useSitePathname();
  const privateRoute = isPrivatePath(pathname);
  const trackPageview = useRef<(() => void) | null>(null);

  useEffect(() => {
    const key = POSTHOG_KEY;
    if (!key || privateRoute) return;

    let mounted = true;
    const active = () => mounted && !isPrivatePath(window.location.pathname);
    const sink = createLazyEventSink<PostHogClient | null, AnalyticsEvent>(
      () => loadPublicClient(key, active),
      (client, event) => {
        if (active()) client?.capture(event.name, event.properties);
      },
      initializedClient ? undefined : afterPageSettles,
    );
    function capture(name: string, properties: Record<string, unknown>) {
      if (active()) void sink.push({ name, properties });
    }
    trackPageview.current = () => capture("$pageview", {
      $current_url: publicAnalyticsUrl(window.location.href, window.location.origin),
    });
    function trackPageleave() {
      if (active()) initializedClient?.capture("$pageleave");
    }

    function trackLinkClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }

      const anchor = target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) {
        return;
      }

      const linkEvent = getLinkEvent(anchor);
      if (!linkEvent) {
        return;
      }

      capture(linkEvent.event, {
        destination: linkEvent.destination,
        source_path: window.location.pathname,
      });
    }

    function trackSubmission() {
      capture("portfolio_contact_submission_succeeded", {
        source_path: window.location.pathname,
      });
    }

    function trackCopiedEmail() {
      capture("portfolio_contact_email_copied", {
        source_path: window.location.pathname,
      });
    }

    function trackProjectHover(event: Event) {
      const detail = (event as CustomEvent<{
        dwell_ms?: number;
        project_slug?: string;
      }>).detail;

      if (
        !detail ||
        typeof detail.project_slug !== "string" ||
        typeof detail.dwell_ms !== "number"
      ) {
        return;
      }

      capture("portfolio_project_engaged_hover", {
        dwell_ms: Math.min(Math.round(detail.dwell_ms / 100) * 100, 120_000),
        project_slug: detail.project_slug,
        source_path: window.location.pathname,
      });
    }

    window.addEventListener("pagehide", trackPageleave);
    document.addEventListener("click", trackLinkClick);
    window.addEventListener("portfolio-submission-succeeded", trackSubmission);
    window.addEventListener("contact-email-copied", trackCopiedEmail);
    window.addEventListener("portfolio-project-engaged-hover", trackProjectHover);

    return () => {
      mounted = false;
      trackPageview.current = null;
      window.removeEventListener("pagehide", trackPageleave);
      document.removeEventListener("click", trackLinkClick);
      window.removeEventListener("portfolio-submission-succeeded", trackSubmission);
      window.removeEventListener("contact-email-copied", trackCopiedEmail);
      window.removeEventListener(
        "portfolio-project-engaged-hover",
        trackProjectHover,
      );
    };
  }, [privateRoute]);

  useEffect(() => {
    trackPageview.current?.();
  }, [pathname]);

  return null;
}
