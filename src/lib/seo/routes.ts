import { seoConfig } from "@/config/seo";

export function getPublicSeoRoutes() {
  return Object.values(seoConfig.routeMetadata).map((route) => ({
    path: route.path,
    priority: route.priority,
    changeFrequency: route.changeFrequency,
  }));
}
