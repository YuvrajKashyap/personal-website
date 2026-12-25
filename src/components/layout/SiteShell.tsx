import { WarpTransit } from "@/components/effects/WarpTransit";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteCursor } from "@/components/motion/SiteCursor";
import { SiteStructuredData } from "@/components/seo/SiteStructuredData";

/** The public shell: navigation, page, footer and the site-wide effects. */
export function SiteShell({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <div id="main-content" tabIndex={-1}>
        {children}
      </div>
      <SiteFooter />
      <SiteStructuredData />
      <WarpTransit />
      <SiteCursor />
    </div>
  );
}
