import type { MetadataRoute } from "next";

import { absoluteUrl } from "@/lib/seo/metadata";
import { getProjectSeoRoutes, getPublicSeoRoutes } from "@/lib/seo/routes";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [...getPublicSeoRoutes(), ...(await getProjectSeoRoutes())].map((route) => ({
    url: absoluteUrl(route.path),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
