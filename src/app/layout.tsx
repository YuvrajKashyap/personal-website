import type { Metadata } from "next";
import type { ReactNode } from "react";

import { seoConfig } from "@/config/seo";
import "./fonts.generated.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(seoConfig.siteUrl),
  applicationName: seoConfig.siteName,
  title: {
    default: seoConfig.defaultTitle,
    template: seoConfig.titleTemplate,
  },
  description: seoConfig.defaultDescription,
  authors: [...seoConfig.authors],
  creator: seoConfig.creator,
  publisher: seoConfig.creator,
  keywords: [...seoConfig.keywords],
  category: "personal website",
  alternates: {
    canonical: seoConfig.siteUrl,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: seoConfig.siteName,
    title: seoConfig.defaultTitle,
    description: seoConfig.defaultDescription,
    url: seoConfig.siteUrl,
    images: [
      {
        url: seoConfig.ogImage.path,
        width: seoConfig.ogImage.width,
        height: seoConfig.ogImage.height,
        alt: seoConfig.ogImage.alt,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: seoConfig.defaultTitle,
    description: seoConfig.defaultDescription,
    images: [seoConfig.ogImage.path],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

/**
 * Holds the shared metadata and styles only. The `<html>` element itself comes
 * from `RootDocument` in the layouts below, because its theme has to be known
 * when the page is built (Home) or requested (everything else).
 */
export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}
