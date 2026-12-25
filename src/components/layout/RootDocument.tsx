import type { ReactNode } from "react";
import { preload } from "react-dom";

import { FONT_PRELOADS } from "@/app/font-preloads.generated";
import { PostHogAnalytics } from "@/components/analytics/PostHogAnalytics";
import { VercelAnalytics } from "@/components/analytics/VercelAnalytics";
import { MotionSystemProvider } from "@/components/motion/MotionSystemProvider";
import { ScrollProgressBar } from "@/components/motion/ScrollProgressBar";
import { WarmLazyImages } from "@/components/performance/WarmLazyImages";
import { ThemedHtml } from "@/components/theme/ThemedHtml";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { getRequestTheme } from "@/lib/theme/server";
import type { ThemeMode } from "@/lib/theme/theme";

type RootDocumentProps = Readonly<{
  children: ReactNode;
  theme: ThemeMode;
}>;

/** The document every page renders inside, already in the visitor's theme. */
export function RootDocument({ children, theme }: RootDocumentProps) {
  // Self-hosted fonts, trimmed at build time (scripts/fonts/build-fonts.mjs).
  // Only the trimmed Latin files are preloaded, exactly as next/font did.
  for (const href of FONT_PRELOADS) {
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "" });
  }
  return (
    <ThemedHtml initialTheme={theme}>
      <body className="flex min-h-full flex-col antialiased">
        <ThemeProvider initialTheme={theme}>
          <MotionSystemProvider>
            <ScrollProgressBar />
            {children}
          </MotionSystemProvider>
        </ThemeProvider>
        <VercelAnalytics />
        <PostHogAnalytics />
        <WarmLazyImages />
      </body>
    </ThemedHtml>
  );
}

/** For pages rendered per request: takes the theme from the cookie. */
export async function RequestDocument({ children }: Readonly<{ children: ReactNode }>) {
  return <RootDocument theme={await getRequestTheme()}>{children}</RootDocument>;
}
