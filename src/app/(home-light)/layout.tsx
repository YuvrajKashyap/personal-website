import type { ReactNode } from "react";

import { RootDocument } from "@/components/layout/RootDocument";
import { SiteShell } from "@/components/layout/SiteShell";

export default function HomeLightLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <RootDocument theme="light">
      <SiteShell>{children}</SiteShell>
    </RootDocument>
  );
}
