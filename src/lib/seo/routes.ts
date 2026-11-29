import { seoConfig } from "@/config/seo";
import { getPublishedProjectsData } from "@/lib/projects/project-data-source";

export function getPublicSeoRoutes() {
  return Object.values(seoConfig.routeMetadata).map((route) => ({
    path: route.path,
    priority: route.priority,
    changeFrequency: route.changeFrequency,
  }));
}

export async function getProjectSeoRoutes() {
  const projects = await getPublishedProjectsData();
  return projects.map((project) => ({
    path: `/projects/${project.slug}`,
    priority: project.priority === "flagship" ? 0.82 : 0.66,
    changeFrequency: "monthly" as const,
  }));
}
