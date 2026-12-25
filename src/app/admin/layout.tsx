import type { ReactNode } from "react";

import { RequestDocument } from "@/components/layout/RootDocument";

export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <RequestDocument>{children}</RequestDocument>;
}
