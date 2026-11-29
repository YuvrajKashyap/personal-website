import { redirect } from "next/navigation";

import { AdminAccessDenied } from "@/features/admin/AdminAccessDenied";
import { AdminDashboard } from "@/features/admin/AdminDashboard";
import { AdminSetupNotice } from "@/features/admin/AdminSetupNotice";
import { AdminShell } from "@/features/admin/AdminShell";
import { getAllProjects } from "@/lib/projects/projects";
import { getProjectsDataSourceStatus } from "@/lib/projects/project-data-source";
import { createNoindexMetadata } from "@/lib/seo/metadata";
import { getAdminAuthState } from "@/lib/supabase/auth";

// Admin must never be prerendered; auth is resolved per request from cookies.
export const dynamic = "force-dynamic";

export const metadata = createNoindexMetadata(
  "Admin",
  "Private admin surface for site operations.",
  "/admin",
);

export default async function AdminPage() {
  const authState = await getAdminAuthState();

  if (authState.status === "unauthenticated") {
    redirect("/admin/login");
  }

  if (authState.status === "not_configured") {
    return (
      <AdminShell eyebrow="Admin Setup" title="Admin setup required">
        <AdminSetupNotice authState={authState} />
      </AdminShell>
    );
  }

  if (
    authState.status === "access_denied" ||
    authState.status === "authorization_error"
  ) {
    return (
      <AdminShell eyebrow="Admin Access" title="Access needs review">
        <AdminAccessDenied authState={authState} />
      </AdminShell>
    );
  }

  return (
    <AdminShell eyebrow="Admin Dashboard" title="Site operations">
      <AdminDashboard
        authState={authState}
        dataSourceStatus={getProjectsDataSourceStatus()}
        localProjectCount={getAllProjects().length}
      />
    </AdminShell>
  );
}
