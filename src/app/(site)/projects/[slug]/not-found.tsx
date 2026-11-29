"use client";

import { useParams } from "next/navigation";

import { PageHero } from "@/components/layout/PageHero";
import { SectionShell } from "@/components/layout/SectionShell";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ProjectDetailBoundary() {
  const { slug } = useParams<{ slug: string }>();
  return (
    <main className="internal-page project-detail">
      <PageHero
        eyebrow="Project Detail"
        title="Project not available"
        description={`No public project detail is available for ${slug}.`}
        status="Content boundary"
        meta={["Project data checked", "No public case study"]}
        secondaryAction={{ label: "Back to Projects", href: "/#home-projects-preview" }}
        variant="detail"
      />
      <SectionShell id="project-detail-boundary" variant="wide">
        <EmptyState
          eyebrow="Project Boundary"
          title="No approved project record was found."
          description="Unknown and hidden project slugs stay behind a clear boundary instead of showing invented content."
          action={{ label: "Back to Projects", href: "/#home-projects-preview" }}
        />
      </SectionShell>
    </main>
  );
}
