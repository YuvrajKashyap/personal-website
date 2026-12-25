import type { Metadata } from "next";

import { SpacetimeField } from "@/components/effects/SpacetimeField";
import { WarpTransit } from "@/components/effects/WarpTransit";
import { FullPageLinks } from "@/components/layout/FullPageLinks";
import { RequestDocument } from "@/components/layout/RootDocument";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Reveal } from "@/components/motion/Reveal";
import { SiteCursor } from "@/components/motion/SiteCursor";
import { WordReveal } from "@/components/motion/WordReveal";
import { LinkButton } from "@/components/ui/LinkButton";
import { seoConfig } from "@/config/seo";
import "./fonts.generated.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(seoConfig.siteUrl),
  title: `Page not found | ${seoConfig.siteName}`,
  robots: { index: false, follow: false },
};

/**
 * Unmatched routes resolve here. Next serves this file on its own, outside
 * every layout, so it brings the document, the styles and the public shell
 * with it. (A root `not-found.tsx` would be rendered along with every page,
 * and its theme cookie would stop Home from being prerendered.) The whole
 * viewport is one gravity well.
 */
export default function GlobalNotFound() {
  return (
    <RequestDocument>
      <div className="min-h-screen bg-background text-foreground">
        <SiteHeader />
        <main id="main-content" tabIndex={-1} className="lost-page">
          <SpacetimeField variant="abyss" />
          <div className="lost-copy site-container">
            <Reveal>
              <p className="text-kicker">Error 404</p>
            </Reveal>
            <h1 className="text-page-title text-balance">
              <WordReveal text="Past the event horizon." delay={0.1} />
            </h1>
            <Reveal delay={0.3}>
              <p className="text-body-large text-pretty">
                Nothing at this address made it back out. Set a course for
                somewhere that exists.
              </p>
            </Reveal>
            <Reveal className="cluster" delay={0.4} variant="cta">
              <LinkButton href="/" magnetic>Return home</LinkButton>
              <LinkButton href="/#home-projects-preview" variant="secondary" magnetic>
                Browse projects
              </LinkButton>
            </Reveal>
          </div>
        </main>
        <FullPageLinks />
        <WarpTransit />
        <SiteCursor />
      </div>
    </RequestDocument>
  );
}
