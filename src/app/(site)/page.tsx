import { HomeView } from "@/features/home/HomeView";
import { createPageMetadata } from "@/lib/seo/metadata";
import { getRequestTheme } from "@/lib/theme/server";

export const metadata = createPageMetadata("home");

export default async function Page() {
  return <HomeView serverTheme={await getRequestTheme()} />;
}
