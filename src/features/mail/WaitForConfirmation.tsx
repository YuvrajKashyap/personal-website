"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Kit redirects the reader and delivers its signed events independently.
export function WaitForConfirmation() {
  const router = useRouter();
  useEffect(() => {
    const timers = [1, 3, 7, 15, 30, 60].map(seconds =>
      window.setTimeout(() => router.refresh(), seconds * 1000));
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, [router]);
  return null;
}
