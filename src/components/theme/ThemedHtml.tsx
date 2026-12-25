"use client";

import { useSyncExternalStore, type ReactNode } from "react";

import type { ThemeMode } from "@/lib/theme/theme";
import { getThemeSnapshot, subscribeToTheme } from "@/lib/theme/theme-store";

/**
 * `<html>` with the live theme. The server sends the right theme already; the
 * store matters when a page fetched before a theme switch is opened after it.
 */
export function ThemedHtml({
  children,
  initialTheme,
}: Readonly<{ children: ReactNode; initialTheme: ThemeMode }>) {
  const theme = useSyncExternalStore(subscribeToTheme, getThemeSnapshot, () => initialTheme);
  return (
    <html lang="en" data-theme={theme} suppressHydrationWarning className="h-full">
      {children}
    </html>
  );
}
