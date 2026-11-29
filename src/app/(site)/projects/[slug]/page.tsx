import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { ProjectDetailPage } from "@/features/projects/ProjectDetailPage";
import {
  getPublishedProjectsData,
  getPublishedProjectBySlugData,
  getRelatedProjectsData,
} from "@/lib/projects";
import ProjectDetailBoundary from "./not-found";
import { usesLocalProjectData } from "@/lib/supabase/config";
import { createProjectMetadata } from "@/lib/seo/metadata";

type ProjectDetailRouteProps = {
  params: Promise<{
    slug: string;
  }>;
};

// An empty static-params list still enables on-demand static generation.
// Remote publication instead needs a genuinely dynamic detail route.
export const generateStaticParams = !usesLocalProjectData()
  ? undefined
  : async () => (await getPublishedProjectsData()).map((project) => ({ slug: project.slug }));

export async function generateMetadata({
  params,
}: ProjectDetailRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublishedProjectBySlugData(slug);

  return createProjectMetadata(project);
}

export default async function ProjectDetailRoute({
  params,
}: ProjectDetailRouteProps) {
  const { slug } = await params;
  const project = await getPublishedProjectBySlugData(slug);

  if (!project) {
    if (usesLocalProjectData()) return <ProjectDetailBoundary />;
    notFound();
  }

  return (
    <ProjectDetailPage
      project={project}
      relatedProjects={await getRelatedProjectsData(project)}
    />
  );
}
