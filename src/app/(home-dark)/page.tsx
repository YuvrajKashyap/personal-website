import { HomeView } from "@/features/home/HomeView";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata("home");

/**
 * Home, prerendered for the default (dark) theme so it is served straight from
 * the CDN. Visitors whose `yk-theme` cookie says light get the light copy at
 * `/home-light` instead (see `next.config.ts`).
 */
export default function HomeDarkPage() {
  return <HomeView serverTheme="dark" />;
}
