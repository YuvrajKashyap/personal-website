import type { ReactNode } from "react";

import { RootDocument } from "@/components/layout/RootDocument";
import { SiteShell } from "@/components/layout/SiteShell";

export default function HomeDarkLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <RootDocument theme="dark">
      <SiteShell>{children}</SiteShell>
    </RootDocument>
  );
}
