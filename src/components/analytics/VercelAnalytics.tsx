"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { usePathname } from "next/navigation";

import { isPrivatePath, publicAnalyticsUrl } from "./privacy";

function sanitizeEvent<T extends { url: string }>(event: T) {
  if (isPrivatePath(window.location.pathname)) return null;
  const url = publicAnalyticsUrl(event.url, window.location.origin);
  return url ? { ...event, url } : null;
}

export function VercelAnalytics() {
  const pathname = usePathname();

  if (isPrivatePath(pathname)) {
    return null;
  }

  return (
    <>
      <Analytics beforeSend={sanitizeEvent} />
      <SpeedInsights beforeSend={sanitizeEvent} />
    </>
  );
}
