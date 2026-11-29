import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { ProjectDetailPage } from "@/features/projects/ProjectDetailPage";
import {
  getPublishedProjectsData,
  getPublishedProjectBySlugData,
  getRelatedProjectsData,
} from "@/lib/projects";
import { createProjectMetadata } from "@/lib/seo/metadata";

type ProjectDetailRouteProps = {
  params: Promise<{
    slug: string;
  }>;
};

export async function generateStaticParams() {
  const projects = await getPublishedProjectsData();
  return projects.map((project) => ({ slug: project.slug }));
}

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
    notFound();
  }

  return (
    <ProjectDetailPage
      project={project}
      relatedProjects={await getRelatedProjectsData(project)}
    />
  );
}
