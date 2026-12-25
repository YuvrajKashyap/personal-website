import type { ReactNode } from "react";

import { RequestDocument } from "@/components/layout/RootDocument";
import { SiteShell } from "@/components/layout/SiteShell";

export default function SiteLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <RequestDocument>
      <SiteShell>{children}</SiteShell>
    </RequestDocument>
  );
}
